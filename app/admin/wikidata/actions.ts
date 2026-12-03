"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../access";
import {filmDetails,validQid} from "../../lib/wikidata";
import {uuidPattern} from "../../lib/seo";
export async function importWikidata(form:FormData){
 const {supabase}=await requireCatalogAdmin();
 const id=String(form.get("qid")??""),target=String(form.get("target")??"");
 if(!validQid(id)||form.get("confirm")!=="yes"||(target&&!uuidPattern.test(target)))redirect("/admin/wikidata?error=1");
 let d:Awaited<ReturnType<typeof filmDetails>>;
 try{d=await filmDetails(id);}catch{redirect("/admin/wikidata?id="+id+"&error=1");}
 if(!d.year||!d.title.trim())redirect("/admin/wikidata?id="+id+"&error=1");
 if(!target){const settings=await supabase.from("omh_catalog_publication_settings").select("cutoff_year").eq("singleton",true).maybeSingle();if(settings.error||!settings.data||d.year>settings.data.cutoff_year)redirect("/admin/wikidata?id="+id+"&error=cutoff");}
 let result=await supabase.rpc("omh_admin_import_wikidata_with_studio",{p_qid:id,p_title:d.title,p_year:d.year,p_runtime:form.get("runtime")==="yes"?d.runtime:null,p_genre1:form.get("genre1")==="yes"?d.genres[0]??null:null,p_genre2:form.get("genre2")==="yes"?d.genres[1]??null:null,p_studio:form.get("studio")==="yes"?d.studio:null,p_target:target||null});
 // Missing RPC only: preserve existing imports until the reviewed migration is activated.
 if(result.error?.code==="PGRST202"&&form.get("studio")!=="yes")result=await supabase.rpc("omh_admin_import_wikidata",{p_qid:id,p_title:d.title,p_year:d.year,p_runtime:form.get("runtime")==="yes"?d.runtime:null,p_genre1:form.get("genre1")==="yes"?d.genres[0]??null:null,p_genre2:form.get("genre2")==="yes"?d.genres[1]??null:null,p_target:target||null});
 const {data,error}=result;
 if(error||typeof data!=="string")redirect("/admin/wikidata?id="+id+"&error=1");
 revalidatePath("/movies/suggest");revalidatePath("/admin/suggestions");revalidatePath("/notifications");
 revalidatePath("/");revalidatePath("/admin");revalidatePath("/movies/"+data);
 if(form.get("next")==="posters")redirect("/admin/wikidata/images?"+new URLSearchParams({kind:"movie",id:data,discover:"yes"}));
 redirect("/admin/movies/"+data+"?saved=1");
}
