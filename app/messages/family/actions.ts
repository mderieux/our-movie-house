"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../../lib/supabase/server";
import {uuidPattern} from "../../lib/seo";
export async function sendFamilyMessage(form:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fmessages%2Ffamily");
 const group=String(form.get("group")??""),movie=String(form.get("movie")??""),body=String(form.get("body")??"").trim();
 if(!uuidPattern.test(group))redirect("/messages/family");
 const url="/messages/family?group="+group;
 if((movie&&!uuidPattern.test(movie))||body.length>2000||(!body&&!movie))redirect(url+"&error=Enter+a+message+or+choose+a+movie");
 const {error}=await s.from("omh_family_messages").insert({group_id:group,sender_id:user.id,body:body||"Thought the group might enjoy this movie!",movie_id:movie||null});
 if(error)redirect(url+"&error=Unable+to+send+this+message");
 revalidatePath("/messages/family");redirect(url);
}

export async function saveFamilyMessagePreference(form:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fmessages%2Ffamily");
 const group=String(form.get("group")??""),operation=String(form.get("operation")??"");
 if(!uuidPattern.test(group)||!["read","mute","unmute"].includes(operation))redirect("/messages/family");
 const {data,error}=await s.rpc("omh_set_family_message_preference",{p_group:group,p_operation:operation});
 revalidatePath("/","layout");redirect("/messages/family?group="+group+(error||data!==true?"&error=Unable+to+save+conversation+preference":""));
}
