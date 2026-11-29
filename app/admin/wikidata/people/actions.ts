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
 if(!d.credits.some(c=>c.qid===p.data!.wikidata_id&&c.role===role))redirect(back+"&error=1");
 const {error}=await supabase.rpc("omh_admin_add_wikidata_credit",{p_movie:movie,p_person:person,p_movie_qid:m.data.wikidata_id,p_person_qid:p.data.wikidata_id,p_role:role});
 revalidatePath("/movies/"+movie);revalidatePath("/people/"+person);redirect(back+(error?"&error=1":"&saved=1"));
}
