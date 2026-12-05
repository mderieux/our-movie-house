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
 if(error)redirect(url+"&error="+encodeURIComponent("Unable to send. Messaging may be disabled or unavailable between these accounts."));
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

export async function saveConversationPreference(form:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fmessages");
 const peer=String(form.get("peer")??""),operation=String(form.get("operation")??"");
 if(!uuidPattern.test(peer)||peer===user.id||!["archive","restore","block","unblock"].includes(operation))redirect("/messages?error=Invalid+conversation");
 const patch=operation==="archive"||operation==="restore"?{archived:operation==="archive"}:{blocked:operation==="block"};
 const {error}=await s.from("omh_dm_preferences").upsert({user_id:user.id,peer_id:peer,...patch},{onConflict:"user_id,peer_id",defaultToNull:false});
 revalidatePath("/","layout");
 redirect(error?"/messages?friend="+peer+"&error=Unable+to+save+conversation+preference":operation==="archive"?"/messages":"/messages?friend="+peer);
}
export async function saveMessagingSettings(form:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fmessages");
 const {error}=await s.from("omh_dm_settings").upsert({user_id:user.id,accepts_messages:form.get("accepts_messages")==="yes"},{onConflict:"user_id"});
 revalidatePath("/","layout");redirect("/messages"+(error?"?error=Unable+to+save+messaging+settings":""));
}
