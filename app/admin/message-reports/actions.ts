"use server";
import {requireCatalogAdmin} from "../access";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {uuidPattern} from "../../lib/seo";
export async function reviewMessageReport(form:FormData){
 const {supabase:s}=await requireCatalogAdmin();
 const id=String(form.get("id")??""),status=String(form.get("status")??"");
 if(!uuidPattern.test(id)||!["open","resolved","dismissed"].includes(status))redirect("/admin/message-reports?error=1");
 const {error}=await s.from("omh_message_reports").update({status}).eq("id",id);
 revalidatePath("/admin/message-reports");redirect("/admin/message-reports?"+(error?"error=1":"saved=1"));
}
