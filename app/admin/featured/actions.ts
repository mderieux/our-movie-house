"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {requireCatalogAdmin} from "../access";
export async function setFeatured(f:FormData){
 const {supabase:s}=await requireCatalogAdmin();const id=String(f.get("movie")??"");
 if(id&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))redirect("/admin/featured?error=1");
 const {data,error}=await s.from("omh_featured_film").update({movie_id:id||null}).eq("singleton",true).select("singleton").maybeSingle();
 if(error||!data)redirect("/admin/featured?error=1");revalidatePath("/");revalidatePath("/admin/featured");redirect("/admin/featured?saved=1");
}
