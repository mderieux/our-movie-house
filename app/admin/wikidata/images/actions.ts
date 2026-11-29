"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../../access";
import {commonsReview} from "../../../lib/wikidata";
import {uuidPattern} from "../../../lib/seo";
export async function approveImage(f:FormData){
 const {supabase}=await requireCatalogAdmin();const kind=String(f.get("kind")??""),id=String(f.get("id")??""),filename=String(f.get("filename")??""),author=String(f.get("author")??"").trim(),notes=String(f.get("notes")??"").trim();
 if(!["movie","person"].includes(kind)||!uuidPattern.test(id)||f.get("confirm")!=="yes"||!author||author.length>1000||notes.length>1000)redirect("/admin/wikidata/images?error=1");
 const back="/admin/wikidata/images?"+new URLSearchParams({kind,id,file:filename});
 let image:Awaited<ReturnType<typeof commonsReview>>;try{image=await commonsReview(filename);}catch{redirect(back+"&error=1");}
 if((image?.license==="Public domain"&&!notes)||!image?.candidate||!image.url||image.url!==String(f.get("reviewed_url")??"")||image.license!==String(f.get("reviewed_license")??""))redirect(back+"&error=1");
 const {error}=await supabase.rpc("omh_admin_approve_commons_image_v2",{p_kind:kind,p_target:id,p_url:image.url,p_source:image.source,p_filename:image.filename,p_license:image.license,p_license_url:image.licenseUrl,p_author:author,p_notes:notes,p_replace:f.get("replace")==="yes"});
 revalidatePath("/","layout");redirect(back+(error?"&error=1":"&saved=1"));
}
export async function removeImage(f:FormData){
 const {supabase}=await requireCatalogAdmin();const kind=String(f.get("kind")??""),id=String(f.get("id")??"");
 if(!["movie","person"].includes(kind)||!uuidPattern.test(id)||f.get("confirm")!=="yes")redirect("/admin/wikidata/images?error=1");
 const {error}=await supabase.rpc("omh_admin_remove_commons_image",{p_kind:kind,p_target:id});
 revalidatePath("/","layout");redirect("/admin/wikidata/images?"+new URLSearchParams({kind,id,...(error?{error:"1"}:{saved:"1"})}));
}
