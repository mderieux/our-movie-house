"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../../lib/supabase/server";
const path="/my-movie-house/personal-titles";
async function session(){const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next="+encodeURIComponent(path));return {s,user};}
function done(status:string):never{revalidatePath(path);redirect(path+"?"+status+"=1");}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function addPersonalTitle(form:FormData){
 const {s}=await session();const title=String(form.get("title")??"").trim(),release_year=Number(form.get("year"));
 if(!title||title.length>200||!Number.isInteger(release_year)||release_year<1880||release_year>2100)done("invalid");
 const {error}=await s.from("omh_personal_films").insert({title,release_year});
 done(error?.code==="23505"?"duplicate":error?"error":"saved");
}
export async function requestPublication(form:FormData){
 const {s,user}=await session();const id=String(form.get("id")??"");if(!uuid.test(id)||form.get("confirm")!=="yes")done("invalid");
 const {data,error}=await s.from("omh_personal_films").select("title,release_year").eq("id",id).eq("user_id",user.id).maybeSingle();
 if(error||!data)done("error");
 const {error:requestError}=await s.from("omh_publication_requests").insert({title:data.title,release_year:data.release_year});
 done(requestError?.code==="23505"?"duplicate":requestError?"error":"requested");
}
