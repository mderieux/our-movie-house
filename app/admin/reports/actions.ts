"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../access";
export async function reviewReport(f:FormData){
 const {supabase:s}=await requireCatalogAdmin();const id=String(f.get("id")??""),status=String(f.get("status")??"");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||!["open","reviewing","resolved","dismissed"].includes(status))redirect("/admin/reports?error=1");
 const {data,error}=await s.from("omh_catalog_reports").update({status}).eq("id",id).select("id").maybeSingle();revalidatePath("/admin/reports");redirect("/admin/reports"+(error||!data?"?error=1":"?saved=1"));
}
