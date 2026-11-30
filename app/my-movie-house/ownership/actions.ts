"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../../lib/supabase/server";
const formats=["4K UHD","Blu-ray","DVD","Digital","VHS","LaserDisc","HD DVD","Betamax","Other"];
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const field=(f:FormData,k:string)=>String(f.get(k)??"").trim();
const validDate=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
async function session(){const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fmy-movie-house%2Fownership");return {s,user};}
function finish(ok:boolean):never{revalidatePath("/my-movie-house");revalidatePath("/my-movie-house/ownership");revalidatePath("/my-movie-house/library");redirect("/my-movie-house/ownership?"+(ok?"saved=1":"error=1"));}
export async function addCopy(form:FormData){
 const {s,user}=await session();
 const movie=field(form,"movie"),title=field(form,"title"),year=field(form,"year"),format=field(form,"format"),edition=field(form,"edition"),date=field(form,"date"),quantity=Number(field(form,"quantity"));
 if(!formats.includes(format)||edition.length>200||!Number.isInteger(quantity)||quantity<1||quantity>999||(date&&!validDate(date)))finish(false);
 if(movie?(!uuid.test(movie)||!!title||!!year):(!title||title.length>200||(year&&(!/^\d{4}$/.test(year)||Number(year)<1800||Number(year)>2100))))finish(false);
 const {error}=await s.from("omh_owned_movie_copies").insert({user_id:user.id,movie_id:movie||null,personal_title:movie?null:title,personal_year:movie||!year?null:Number(year),format,edition:edition||null,quantity,acquired_on:date||null});finish(!error);
}
export async function removeCopy(form:FormData){
 const {s,user}=await session();const id=field(form,"id");if(!uuid.test(id)||field(form,"confirm")!=="yes")finish(false);
 const {data,error}=await s.from("omh_owned_movie_copies").delete().eq("id",id).eq("user_id",user.id).select("id").maybeSingle();finish(!error&&!!data);
}
export async function removeLegacyCopy(form:FormData){
 const {s,user}=await session();const movie=field(form,"movie"),format=field(form,"format");if(!uuid.test(movie)||!formats.includes(format)||field(form,"confirm")!=="yes")finish(false);
 const {data,error}=await s.from("omh_owned_movies").delete().eq("user_id",user.id).eq("movie_id",movie).eq("format",format).select("movie_id").maybeSingle();finish(!error&&!!data);
}
