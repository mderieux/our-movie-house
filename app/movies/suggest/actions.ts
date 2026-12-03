"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../../lib/supabase/server";
import {filmDetails,validQid} from "../../lib/wikidata";
const path="/movies/suggest";
const fail=(message:string)=>redirect(path+"?error="+encodeURIComponent(message));
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function submitClassic(form:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fmovies%2Fsuggest");
 const id=String(form.get("qid")??""),reason=String(form.get("reason")??"").trim();
 if(!validQid(id)||reason.length>1000)fail("Choose a valid film and keep your reason under 1,000 characters.");
 let d:Awaited<ReturnType<typeof filmDetails>>|null=null;
 try{d=await filmDetails(id);}catch{}
 if(!d||d.year===null||d.year<1880||d.year>=1970)redirect(path+"?error="+encodeURIComponent("The source must confirm a film released before 1970."));
 const {error}=await s.rpc("omh_submit_classic_with_recognition",{p_qid:d.id,p_title:d.title,p_year:d.year,p_reason:reason,p_notify:form.get("notify")==="on",p_recognition:String(form.get("recognition")??"none")});
 if(error)fail("Unable to submit. This film may already be in the catalog or suggested, or your daily limit may have been reached.");
 revalidatePath(path);redirect(path+"?mine=1&message=Submitted%20for%20consideration");
}
export async function supportClassic(form:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fmovies%2Fsuggest");
 const id=String(form.get("id")??"");if(!uuid.test(id))fail("Invalid suggestion.");
 const {error}=await s.rpc("omh_support_classic",{p_id:id,p_support:form.get("support")==="yes"});
 if(error)fail("Unable to update support. The suggestion may be closed.");
 revalidatePath(path);redirect(path);
}

export async function saveRecognition(form:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fmovies%2Fsuggest");
 const id=String(form.get("id")??""),choice=String(form.get("recognition")??"none");
 if(!uuid.test(id)||!["none","anonymous","named"].includes(choice))fail("Invalid recognition preference.");
 const {error}=await s.rpc("omh_set_classic_recognition",{p_id:id,p_choice:choice});
 if(error)fail("Unable to save your recognition preference.");
 revalidatePath(path);revalidatePath("/movies/[id]","page");redirect(path+"?mine=1&message=Recognition%20preference%20saved");
}
