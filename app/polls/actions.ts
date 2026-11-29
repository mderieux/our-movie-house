"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../lib/supabase/server";
import {requireCatalogAdmin} from "../admin/access";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function votePoll(f:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");
 const poll=String(f.get("poll")??""),option=String(f.get("option")??"");if(!uuid.test(poll)||!uuid.test(option))redirect("/polls?error=1");
 const {error}=await s.rpc("omh_poll_command",{p_action:"vote",p_poll:poll,p_option:option});revalidatePath("/polls");redirect("/polls"+(error?"?error=1":"?saved=1")+"#poll-"+poll);
}
export async function managePoll(f:FormData){
 const {supabase:s}=await requireCatalogAdmin();const action=String(f.get("action")??""),poll=String(f.get("poll")??""),question=String(f.get("question")??"").trim(),labels=String(f.get("labels")??"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(action==="create"){if(!question||question.length>180||labels.length<2||labels.length>8||labels.some(l=>l.length>120)||new Set(labels.map(l=>l.toLowerCase())).size!==labels.length)redirect("/admin/polls?error=1");}
 else if(action!=="close"||!uuid.test(poll)||f.get("confirm")!=="yes")redirect("/admin/polls?error=1");
 const {error}=await s.rpc("omh_poll_command",action==="create"?{p_action:action,p_question:question,p_labels:labels}:{p_action:action,p_poll:poll});revalidatePath("/polls");revalidatePath("/admin/polls");redirect("/admin/polls"+(error?"?error=1":"?saved=1"));
}
