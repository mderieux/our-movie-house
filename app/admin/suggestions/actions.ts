"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../access";
export async function reviewClassic(form:FormData){
 const {supabase}=await requireCatalogAdmin();const id=String(form.get("id")??""),status=String(form.get("status")??"");
 if(!/^[0-9a-f-]{36}$/i.test(id)||!["reviewing","held","approved","declined","added"].includes(status))redirect("/admin/suggestions?error=Invalid%20review");
 const {error}=await supabase.rpc("omh_review_classic",{p_id:id,p_status:status});
 revalidatePath("/admin/suggestions");revalidatePath("/movies/suggest");revalidatePath("/notifications");
 redirect("/admin/suggestions?"+(error?"error=Unable%20to%20save.%20Import%20the%20matching%20movie%20before%20marking%20it%20added.":"message=Review%20saved"));
}
