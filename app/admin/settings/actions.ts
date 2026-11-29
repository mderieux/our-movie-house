"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../access";
export async function saveSettings(f:FormData){
 const {supabase:s}=await requireCatalogAdmin();const announcement=String(f.get("announcement")??"").trim();const announcement_enabled=f.get("enabled")==="yes";
 if(announcement.length>300||(announcement_enabled&&!announcement))redirect("/admin/settings?error=1");
 const {data,error}=await s.from("omh_site_settings").update({announcement:announcement||null,announcement_enabled}).eq("singleton",true).select("singleton").maybeSingle();
 if(error||!data)redirect("/admin/settings?error=1");
 revalidatePath("/","layout");redirect("/admin/settings?saved=1");
}
