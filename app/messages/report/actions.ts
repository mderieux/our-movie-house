"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../../lib/supabase/server";
import {uuidPattern} from "../../lib/seo";
export async function reportMessage(form:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fmessages");
 const id=String(form.get("id")??""),kind=String(form.get("kind")??""),reason=String(form.get("reason")??""),detail=String(form.get("detail")??"").trim();
 if(!uuidPattern.test(id)||!["direct","family"].includes(kind))redirect("/messages");
 const url="/messages/report?id="+id+"&kind="+kind;
 if(!["harassment","spam","inappropriate","other"].includes(reason)||detail.length>500||form.get("confirm")!=="yes")redirect(url+"&error=Choose+a+reason+and+confirm+the+report");
 const {error}=await s.from("omh_message_reports").insert({reporter_id:user.id,message_id:id,message_kind:kind,reason,detail});
 if(error&&error.code!=="23505")redirect(url+"&error=Unable+to+submit+report");
 revalidatePath("/admin/message-reports");redirect(url+"&submitted=1");
}
