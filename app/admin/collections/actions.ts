"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../access";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const seasons=["Any time","Winter","Spring","Summer","Fall","Christmas","Halloween"];
export async function manageCollection(f:FormData){
 const {supabase:s}=await requireCatalogAdmin();const action=String(f.get("action")??""),id=String(f.get("id")??""),movie=String(f.get("movie")??"");
 let path="/admin/collections";let error=true;
 if(action==="create"){
 const name=String(f.get("name")??"").trim(),description=String(f.get("description")??"").trim(),season=String(f.get("season")??"");
 if(name&&name.length<=100&&description.length<=1000&&seasons.includes(season)){const r=await s.from("omh_editorial_collections").insert({name,description:description||null,season}).select("id").single();error=Boolean(r.error||!r.data);if(r.data)path+="/"+r.data.id;}
 }else if(uuid.test(id)){
 path+="/"+id;
 if(action==="publish"||action==="unpublish"){if(action==="unpublish"||f.get("confirm")==="yes"){const r=await s.from("omh_editorial_collections").update({published:action==="publish"}).eq("id",id).select("id").maybeSingle();error=Boolean(r.error||!r.data);}}
 if(action==="add"&&uuid.test(movie)){const r=await s.from("omh_editorial_collection_items").upsert({collection_id:id,movie_id:movie},{onConflict:"collection_id,movie_id",ignoreDuplicates:true});error=Boolean(r.error);}
 if(action==="remove"&&uuid.test(movie)){const r=await s.from("omh_editorial_collection_items").delete().eq("collection_id",id).eq("movie_id",movie).select("movie_id");error=Boolean(r.error||!r.data?.length);}
 if(action==="edit"){const name=String(f.get("name")??"").trim(),description=String(f.get("description")??"").trim(),season=String(f.get("season")??"");if(name&&name.length<=100&&description.length<=1000&&seasons.includes(season)){const r=await s.from("omh_editorial_collections").update({name,description:description||null,season}).eq("id",id).select("id").maybeSingle();error=Boolean(r.error||!r.data);}}
 }
 revalidatePath("/collections");if(uuid.test(id))revalidatePath("/collections/"+id);revalidatePath("/admin/collections");revalidatePath(path);redirect(path+(error?"?error=1":"?saved=1"));
}
