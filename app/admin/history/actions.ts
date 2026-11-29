"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../access";
import {uuidPattern} from "../../lib/seo";
import {fieldsFor} from "./fields";
export async function recordReview(f:FormData){
 const {supabase}=await requireCatalogAdmin();const kind=String(f.get("kind")??""),id=String(f.get("id")??""),field=String(f.get("field")??""),status=String(f.get("status")??""),source=String(f.get("source")??"").trim(),notes=String(f.get("notes")??"").trim();
 const back="/admin/history?"+new URLSearchParams({kind,id});
 if(!["movie","person"].includes(kind)||!uuidPattern.test(id)||!fieldsFor(kind).some(x=>x[0]===field)||!["pending","verified","disputed"].includes(status)||!notes||notes.length>2000||source.length>2000||f.get("confirm")!=="yes")redirect(back+"&error=1");
 if(status==="verified"&&!source)redirect(back+"&error=1");
 if(source)try{const u=new URL(source);if(u.protocol!=="https:"||u.username||u.password)throw Error("Invalid source");}catch{redirect(back+"&error=1");}
 let expected:unknown;try{expected=JSON.parse(String(f.get("expected")??"null"));}catch{redirect(back+"&error=1");}
 const {error}=await supabase.rpc("omh_record_history_review",{p_kind:kind,p_target:id,p_field:field,p_status:status,p_source:source||null,p_notes:notes,p_expected:expected});
 revalidatePath("/admin/history");redirect(back+(error?"&error=1":"&saved=1"));
}
