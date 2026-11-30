"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../access";
const path="/admin/publication";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function finish(ok:boolean):never{revalidatePath(path);if(ok)revalidatePath("/","layout");redirect(path+(ok?"?saved=1":"?error=1"));}
export async function updateCutoff(f:FormData){
 const {supabase:s}=await requireCatalogAdmin();const year=Number(f.get("cutoff"));
 if(!Number.isInteger(year)||year<1880||year>2100||f.get("confirm")!=="yes")finish(false);
 const {data,error}=await s.from("omh_catalog_publication_settings").update({cutoff_year:year,updated_at:new Date().toISOString()}).eq("singleton",true).select("singleton").maybeSingle();finish(!error&&!!data);
}
export async function reviewPublication(f:FormData){
 const {supabase:s}=await requireCatalogAdmin();const id=String(f.get("id")??""),decision=String(f.get("decision")??""),source=String(f.get("source")??"").trim(),note=String(f.get("note")??"").trim(),synopsis=String(f.get("synopsis")??"").trim(),exception=String(f.get("exception")??"").trim();
 if(!uuid.test(id)||!["link","publish","decline"].includes(decision)||f.get("confirm")!=="yes"||source.length>1000||note.length>1000||synopsis.length>5000||exception.length>1000)finish(false);
 if(decision!=="decline"){try{const u=new URL(source);if(u.protocol!=="https:"||u.username||u.password)finish(false);}catch{finish(false);}}
 const {error}=await s.rpc("omh_review_publication",{p_request:id,p_decision:decision,p_source:source,p_note:note,p_synopsis:synopsis,p_exception:exception});finish(!error);
}
