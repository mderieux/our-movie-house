"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../access";
import {uuidPattern} from "../../lib/seo";
export async function reviewDuplicate(f:FormData){
 const {supabase}=await requireCatalogAdmin();const kind=String(f.get("kind")??""),ids=[String(f.get("left")??"").toLowerCase(),String(f.get("right")??"").toLowerCase()].sort(),decision=String(f.get("decision")??""),notes=String(f.get("notes")??"").trim();
 if(!["movie","person"].includes(kind)||ids.some(id=>!uuidPattern.test(id))||ids[0]===ids[1]||!["pending","distinct","possible_duplicate","confirmed_duplicate"].includes(decision)||!notes||notes.length>2000||f.get("confirm")!=="yes")redirect("/admin/duplicates?error=1");
 const back="/admin/duplicates?"+new URLSearchParams({kind,left:ids[0],right:ids[1]});
 const {error}=await supabase.from("omh_duplicate_reviews").insert({kind,left_id:ids[0],right_id:ids[1],decision,notes});
 revalidatePath("/admin/duplicates");redirect(back+(error?"&error=1":"&saved=1"));
}
