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
 const kind=String(form.get("share_kind")??"text"),movie=String(form.get("movie_id")??""),event=String(form.get("event_id")??"");
 const url="/messages?friend="+peer;
 const returnUrl=url+(uuidPattern.test(movie)?"&movie="+movie:"")+(uuidPattern.test(event)?"&event="+event:"");
 if(!["text","movie","recommendation","rating","event"].includes(kind)||body.length>2000||(kind==="text"&&!body))redirect(returnUrl+"&error=Enter+a+valid+message+or+attachment");
 if((["movie","recommendation","rating"].includes(kind)&&!uuidPattern.test(movie))||(kind==="event"&&!uuidPattern.test(event)))redirect(returnUrl+"&error=Choose+a+valid+attachment");
 const fallback=kind==="recommendation"?"I recommend this movie!":kind==="rating"?"Here is my rating for this movie.":kind==="event"?"Here is your movie night invitation.":"Thought you might enjoy this movie.";
 const {error}=await s.from("omh_direct_messages").insert({sender_id:user.id,recipient_id:peer,body:body||fallback,share_kind:kind,movie_id:["movie","recommendation","rating"].includes(kind)?movie:null,event_id:kind==="event"?event:null});
 if(error)redirect(returnUrl+"&error="+encodeURIComponent("Unable to send. Check messaging permissions, rating visibility, or existing event invitation."));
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
