"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../../access";
import {personDetails,filmDetails,validQid} from "../../../lib/wikidata";
import {uuidPattern} from "../../../lib/seo";
export async function importPerson(form:FormData){
 const {supabase}=await requireCatalogAdmin();const id=String(form.get("qid")??""),target=String(form.get("target")??"");
 const movie=String(form.get("movie")??"");
 const back="/admin/wikidata/people?"+new URLSearchParams({id,...(uuidPattern.test(movie)?{movie}:{})});
 if(!validQid(id)||form.get("confirm")!=="yes"||(target&&!uuidPattern.test(target)))redirect("/admin/wikidata/people?error=1");
 let d:Awaited<ReturnType<typeof personDetails>>;try{d=await personDetails(id);}catch{redirect(back+"&error=1");}
 const {data,error}=await supabase.rpc("omh_admin_import_wikidata_person",{p_qid:id,p_name:d.name,p_birth_year:d.birth.year,p_birth_date:d.birth.date,p_death_year:d.death.year,p_death_date:d.death.date,p_target:target||null});
 if(error||typeof data!=="string")redirect(back+"&error=1");
 revalidatePath("/people");revalidatePath("/people/"+data);revalidatePath("/admin");
 redirect(uuidPattern.test(movie)?"/admin/wikidata/credits?movie="+movie:"/admin/people/"+data+"?saved=1");
}
export async function importCredit(form:FormData){
 const {supabase}=await requireCatalogAdmin();const movie=String(form.get("movie")??""),person=String(form.get("person")??""),role=String(form.get("role")??"");
 const back="/admin/wikidata/credits?movie="+movie;
 if(!uuidPattern.test(movie)||!uuidPattern.test(person)||!["Director","Performer"].includes(role)||form.get("confirm")!=="yes")redirect("/admin/wikidata/credits?error=1");
 const [m,p]=await Promise.all([supabase.from("movies").select("wikidata_id").eq("id",movie).maybeSingle(),supabase.from("people").select("wikidata_id").eq("id",person).maybeSingle()]);
 if(m.error||p.error||!m.data?.wikidata_id||!p.data?.wikidata_id)redirect(back+"&error=1");
 let d:Awaited<ReturnType<typeof filmDetails>>;try{d=await filmDetails(m.data.wikidata_id);}catch{redirect(back+"&error=1");}
 const credit=d.credits.find(c=>c.qid===p.data!.wikidata_id&&c.role===role);if(!credit)redirect(back+"&error=1");
 let result=await supabase.rpc("omh_admin_add_wikidata_credit_with_character",{p_movie:movie,p_person:person,p_movie_qid:m.data.wikidata_id,p_person_qid:p.data.wikidata_id,p_role:role,p_character:form.get("includeCharacter")==="yes"?credit.character:null});
 // Missing RPC only: preserve existing imports until the reviewed migration is activated.
 if(result.error?.code==="PGRST202"&&form.get("includeCharacter")!=="yes")result=await supabase.rpc("omh_admin_add_wikidata_credit",{p_movie:movie,p_person:person,p_movie_qid:m.data.wikidata_id,p_person_qid:p.data.wikidata_id,p_role:role});
 const {error}=result;
 revalidatePath("/movies/"+movie);revalidatePath("/people/"+person);redirect(back+(error?"&error=1":"&saved=1"));
}

export async function importCredits(form:FormData){
 const {supabase}=await requireCatalogAdmin();
 const movie=String(form.get("movie")??"");
 if(!uuidPattern.test(movie))redirect("/admin/wikidata/credits?error=1");
 const back="/admin/wikidata/credits?movie="+movie;
 const selected=[...new Set(form.getAll("credit").map(String))];
 if(form.get("confirm")!=="yes"||!selected.length||selected.length>28)redirect(back+"&error=1");
 const entries=selected.map(v=>v.split("|"));
 if(entries.some(e=>e.length!==2||!uuidPattern.test(e[0])||!["Director","Performer"].includes(e[1])))redirect(back+"&error=1");
 const [m,p]=await Promise.all([supabase.from("movies").select("wikidata_id").eq("id",movie).maybeSingle(),supabase.from("people").select("id,wikidata_id").in("id",[...new Set(entries.map(e=>e[0]))])]);
 if(m.error||p.error||!m.data?.wikidata_id)redirect(back+"&error=1");
 const movieQid=m.data.wikidata_id;
 let detail:Awaited<ReturnType<typeof filmDetails>>;
 try{detail=await filmDetails(movieQid);}catch{redirect(back+"&error=1");}
 const ids=new Map((p.data??[]).map(row=>[row.id,row.wikidata_id]));
 if(entries.some(([id,role])=>!detail.credits.some(c=>c.qid===ids.get(id)&&c.role===role)))redirect(back+"&error=1");
 let saved=0,skipped=0;
 for(const [id,role] of entries){
  let result=await supabase.rpc("omh_admin_add_wikidata_credit_with_character",{p_movie:movie,p_person:id,p_movie_qid:movieQid,p_person_qid:ids.get(id),p_role:role,p_character:form.get("includeCharacter")==="yes"?detail.credits.find(c=>c.qid===ids.get(id)&&c.role===role)?.character??null:null});
  // Missing RPC only: preserve existing imports until the reviewed migration is activated.
  if(result.error?.code==="PGRST202"&&form.get("includeCharacter")!=="yes")result=await supabase.rpc("omh_admin_add_wikidata_credit",{p_movie:movie,p_person:id,p_movie_qid:movieQid,p_person_qid:ids.get(id),p_role:role});
  const {error}=result;
  if(error){skipped++;continue;}
  saved++;revalidatePath("/people/"+id);
 }
 revalidatePath("/movies/"+movie);revalidatePath("/admin/wikidata/credits");
 redirect(back+"&bulkSaved="+saved+"&bulkSkipped="+skipped);
}
