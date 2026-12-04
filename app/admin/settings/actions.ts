"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../access";
import {guestAdmin} from "../../lib/external-guest";
import {sendSampleEmails} from "../../lib/sample-email";
export async function saveSettings(f:FormData){
 const {supabase:s}=await requireCatalogAdmin();const announcement=String(f.get("announcement")??"").trim();const announcement_enabled=f.get("enabled")==="yes";
 if(announcement.length>300||(announcement_enabled&&!announcement))redirect("/admin/settings?error=1");
 const {data,error}=await s.from("omh_site_settings").update({announcement:announcement||null,announcement_enabled}).eq("singleton",true).select("singleton").maybeSingle();
 if(error||!data)redirect("/admin/settings?error=1");
 revalidatePath("/","layout");redirect("/admin/settings?saved=1");
}

export async function sendAdminSamples(f:FormData){
 const {user}=await requireCatalogAdmin();
 if(!user.email_confirmed_at||f.get("confirm")!=="yes")redirect("/admin/settings?sample=invalid");
 const s=guestAdmin();if(!s||!process.env.RESEND_API_KEY)redirect("/admin/settings?sample=unavailable");
 const {data,error}=await s.rpc("omh_queue_sample_emails",{p_user:user.id});
 if(error)redirect("/admin/settings?sample=error");
 const result=await sendSampleEmails(user.id);
 const params=new URLSearchParams({sample:"processed",sent:String(result.sent),failed:String(result.failed),queued:String(data??0)});
 redirect("/admin/settings?"+params.toString());
}
