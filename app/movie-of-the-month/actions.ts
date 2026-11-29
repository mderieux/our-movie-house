"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../lib/supabase/server";
import {requireCatalogAdmin} from "../admin/access";
import {sendMonthlyEmails} from "../lib/monthly-email";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function monthlyMemberAction(f:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");
 const ballot=String(f.get("ballot")??""),movie=String(f.get("movie")??""),action=String(f.get("action")??"");
 if(!uuid.test(ballot)||!uuid.test(movie)||!["nominate","vote"].includes(action))redirect("/movie-of-the-month?error=1");
 const {error}=await s.rpc("omh_monthly_command",{p_action:action,p_ballot:ballot,p_movie:movie});
 revalidatePath("/movie-of-the-month");redirect("/movie-of-the-month?ballot="+ballot+(error?"&error=1":"&saved=1"));
}
export async function monthlyAdminAction(f:FormData){
 const {supabase:s}=await requireCatalogAdmin();const action=String(f.get("action")??""),ballot=String(f.get("ballot")??""),month=String(f.get("month")??"");
 if(action==="create"&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))redirect("/admin/monthly?error=1");
 if(action!=="create"&&(!["open","close","delete"].includes(action)||!uuid.test(ballot)))redirect("/admin/monthly?error=1");
 if((action==="close"||action==="delete")&&f.get("confirm")!=="yes")redirect("/admin/monthly?error=1");
 const {error}=await s.rpc("omh_monthly_command",action==="create"?{p_action:action,p_month:month+"-01"}:{p_action:action,p_ballot:ballot});
 if(!error&&action!=="delete"){try{await sendMonthlyEmails();}catch{ /* queued alerts remain available for retry */ }}
 revalidatePath("/notifications");revalidatePath("/","layout");revalidatePath("/movie-of-the-month");revalidatePath("/admin/monthly");redirect("/admin/monthly"+(error?"?error=1":"?saved=1"));
}
