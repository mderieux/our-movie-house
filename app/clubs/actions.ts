"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../lib/supabase/server";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const val=(f:FormData,k:string)=>String(f.get(k)??"").trim();
async function session(){const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");return {s,user};}
function finish(path:string,ok:boolean):never{revalidatePath("/clubs");revalidatePath(path);redirect(path+(ok?"?saved=1":"?error=1"));}
function clubPath(id:string){if(!uuid.test(id))redirect("/clubs?error=1");return "/clubs/"+id;}
export async function createClub(f:FormData){const {s}=await session();const name=val(f,"name"),description=val(f,"description");if(!name||name.length>80||description.length>1000)finish("/clubs",false);const {data,error}=await s.from("omh_clubs").insert({name,description:description||null}).select("id").single();if(error||!data)finish("/clubs",false);finish("/clubs/"+data.id,true);}
export async function joinClub(f:FormData){const {s}=await session();const club_id=val(f,"club");const path=clubPath(club_id);const {error}=await s.from("omh_club_members").insert({club_id});finish(path,!error);}
export async function leaveClub(f:FormData){const {s,user}=await session();const club=val(f,"club");const path=clubPath(club);const {data,error}=await s.from("omh_club_members").delete().eq("club_id",club).eq("user_id",user.id).select("club_id");finish(path,!error&&Boolean(data?.length));}
export async function addThread(f:FormData){const {s}=await session();const club_id=val(f,"club"),title=val(f,"title"),body=val(f,"body");const path=clubPath(club_id);if(!title||title.length>120||!body||body.length>4000)finish(path,false);const {error}=await s.from("omh_club_threads").insert({club_id,title,body});finish(path,!error);}
export async function addReply(f:FormData){const {s}=await session();const club_id=val(f,"club"),thread_id=val(f,"thread"),body=val(f,"body");const path=clubPath(club_id);if(!uuid.test(thread_id))finish(path,false);const threadPath=path+"/threads/"+thread_id;if(!body||body.length>2000)finish(threadPath,false);const {error}=await s.from("omh_club_replies").insert({club_id,thread_id,body});finish(threadPath,!error);}
export async function removeReply(f:FormData){const {s}=await session();const club=val(f,"club"),id=val(f,"id");const path=clubPath(club);if(!uuid.test(id))finish(path,false);const {data,error}=await s.from("omh_club_replies").delete().eq("club_id",club).eq("id",id).select("id");finish(path,!error&&Boolean(data?.length));}
export async function removeThread(f:FormData){const {s}=await session();const club=val(f,"club"),id=val(f,"id");const path=clubPath(club);if(!uuid.test(id)||f.get("confirm")!=="yes")finish(path,false);const {data,error}=await s.from("omh_club_threads").delete().eq("club_id",club).eq("id",id).select("id");finish(path,!error&&Boolean(data?.length));}
