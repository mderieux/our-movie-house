"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../../lib/supabase/server";

const formats = ["4K UHD","Blu-ray","DVD","Digital","VHS","Other"];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function field(form:FormData,key:string){return String(form.get(key)??"").trim();}
function validDate(v:string){return /^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;}
function finish(section:string,ok:boolean){revalidatePath("/my-movie-house");revalidatePath("/my-movie-house/library");redirect("/my-movie-house/library?"+(ok?"saved=1":"error=1")+"#"+section);}
async function session(){const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");return {s,user};}
export async function addDiary(form:FormData){
 const {s,user}=await session();const movie_id=field(form,"movie"),watched_on=field(form,"date"),viewing_context=field(form,"context"),notes=field(form,"notes");
 if(!uuid.test(movie_id)||!validDate(watched_on)||viewing_context.length>120||notes.length>2000)finish("diary",false);
 const {error}=await s.from("omh_diary_entries").insert({user_id:user.id,movie_id,watched_on,viewing_context:viewing_context||null,notes:notes||null});finish("diary",!error);
}
export async function removeDiary(form:FormData){
 const {s,user}=await session();const id=field(form,"id");if(!uuid.test(id))finish("diary",false);
 const {data,error}=await s.from("omh_diary_entries").delete().eq("user_id",user.id).eq("id",id).select("id");finish("diary",!error&&Boolean(data?.length));
}
export async function addOwnership(form:FormData){
 const {s,user}=await session();const movie_id=field(form,"movie"),format=field(form,"format"),edition=field(form,"edition"),acquired_on=field(form,"date");
 if(!uuid.test(movie_id)||!formats.includes(format)||edition.length>200||(acquired_on&&!validDate(acquired_on)))finish("ownership",false);
 const {error}=await s.from("omh_owned_movies").upsert({user_id:user.id,movie_id,format,edition:edition||null,acquired_on:acquired_on||null},{onConflict:"user_id,movie_id,format"});finish("ownership",!error);
}
export async function removeOwnership(form:FormData){
 const {s,user}=await session();const movie_id=field(form,"movie"),format=field(form,"format");if(!uuid.test(movie_id)||!formats.includes(format))finish("ownership",false);
 const {data,error}=await s.from("omh_owned_movies").delete().eq("user_id",user.id).eq("movie_id",movie_id).eq("format",format).select("movie_id");finish("ownership",!error&&Boolean(data?.length));
}
export async function createList(form:FormData){
 const {s,user}=await session();const name=field(form,"name"),description=field(form,"description");if(!name||name.length>80||description.length>500)finish("lists",false);
 const {error}=await s.from("omh_movie_lists").insert({user_id:user.id,name,description:description||null});finish("lists",!error);
}
export async function addListItem(form:FormData){
 const {s,user}=await session();const list_id=field(form,"list"),movie_id=field(form,"movie");if(!uuid.test(list_id)||!uuid.test(movie_id))finish("lists",false);
 const {error}=await s.from("omh_movie_list_items").upsert({user_id:user.id,list_id,movie_id},{onConflict:"list_id,movie_id",ignoreDuplicates:true});finish("lists",!error);
}
export async function removeListItem(form:FormData){
 const {s,user}=await session();const list_id=field(form,"list"),movie_id=field(form,"movie");if(!uuid.test(list_id)||!uuid.test(movie_id))finish("lists",false);
 const {data,error}=await s.from("omh_movie_list_items").delete().eq("user_id",user.id).eq("list_id",list_id).eq("movie_id",movie_id).select("movie_id");finish("lists",!error&&Boolean(data?.length));
}

export async function setListVisibility(form:FormData){
 const {s,user}=await session();const id=field(form,"list"),visibility=field(form,"visibility");if(!uuid.test(id)||!["private","public"].includes(visibility)||(visibility==="public"&&form.get("confirm")!=="yes"))finish("lists",false);
 const {data,error}=await s.from("omh_movie_lists").update({visibility}).eq("id",id).eq("user_id",user.id).select("id").maybeSingle();revalidatePath("/lists");revalidatePath("/lists/"+id);finish("lists",!error&&Boolean(data));
}
