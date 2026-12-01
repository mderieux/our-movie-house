"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../../access";
import {filmAwardCandidates,validQid} from "../../../lib/wikidata";
import {uuidPattern} from "../../../lib/seo";
export async function saveCandidate(form:FormData){
 const {supabase:s}=await requireCatalogAdmin();
 const val=(k:string)=>String(form.get(k)??"").trim();
 const movie=val("movie"),qid=val("qid"),result=val("result"),claimYear=val("claimYear"),event=val("event"),category=val("category"),recipient=val("recipient"),source=val("source"),notes=val("notes");
 const back="/admin/awards/discover?movie="+encodeURIComponent(movie)+"&scan=1";
 if(!uuidPattern.test(movie)||!validQid(qid)||!uuidPattern.test(event)||!["Won","Nominated"].includes(result)||!category||category.length>250||recipient.length>500||source.length>2000||!notes||notes.length>1000||form.get("confirm")!=="yes")redirect(back+"&error=1");
 try{const u=new URL(source);if(u.protocol!=="https:"||u.username||u.password)throw Error("Invalid source");}catch{redirect(back+"&error=1");}
 const [m,e]=await Promise.all([s.from("movies").select("wikidata_id,release_year").eq("id",movie).maybeSingle(),s.from("award_events").select("id,event_year").eq("id",event).maybeSingle()]);
 if(m.error||e.error||!m.data?.wikidata_id||!e.data||e.data.event_year<(m.data.release_year??1880))redirect(back+"&error=1");
 let candidates:Awaited<ReturnType<typeof filmAwardCandidates>>;
 try{candidates=await filmAwardCandidates(m.data.wikidata_id);}catch{redirect(back+"&error=1");}
 const candidate=candidates.find(c=>c.qid===qid&&c.result===result&&String(c.year??"")===claimYear);
 if(!candidate||(candidate.year!==null&&candidate.year!==e.data.event_year))redirect(back+"&error=1");
 const {error}=await s.rpc("omh_admin_save_discovered_award",{p_movie:movie,p_event:event,p_film_qid:m.data.wikidata_id,p_award_qid:qid,p_category:category,p_result:result,p_recipient:recipient||null,p_source:source,p_notes:notes});
 if(error)redirect(back+"&error=1");
 revalidatePath("/movies/"+movie);revalidatePath("/awards");
 redirect(back+"&saved=1");
}
