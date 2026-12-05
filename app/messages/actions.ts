"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../lib/supabase/server";
import {uuidPattern} from "../lib/seo";
export async function sendMessage(form:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();
 if(!user)redirect("/login?next=%2Fmessages");
 const peer=String(form.get("peer")??""),body=String(form.get("body")??"").trim();
 if(!uuidPattern.test(peer)||peer===user.id)redirect("/messages?error=Invalid+recipient");
 const url="/messages?friend="+peer;
 if(!body||body.length>2000)redirect(url+"&error=Enter+a+message+of+1–2000+characters");
 const {error}=await s.from("omh_direct_messages").insert({sender_id:user.id,recipient_id:peer,body});
 if(error)redirect(url+"&error="+encodeURIComponent("Unable to send. Check that you are still friends and try again."));
 revalidatePath("/","layout");redirect(url);
}
export async function markConversationRead(form:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();
 if(!user)redirect("/login?next=%2Fmessages");
 const peer=String(form.get("peer")??"");
 if(!uuidPattern.test(peer))redirect("/messages");
 const {error}=await s.from("omh_direct_messages").update({read_at:new Date().toISOString()}).eq("recipient_id",user.id).eq("sender_id",peer).is("read_at",null);
 revalidatePath("/","layout");redirect("/messages?friend="+peer+(error?"&error=Unable+to+mark+messages+read":""));
}
