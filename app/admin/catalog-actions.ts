"use server";
import {randomUUID} from "node:crypto";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "./access";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const val=(f:FormData,k:string)=>String(f.get(k)??"").trim();
const validUrl=(v:string)=>{if(!v)return true;try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password;}catch{return false;}};
function finish(path:string,ok:boolean){revalidatePath("/admin");revalidatePath("/people");revalidatePath("/awards");revalidatePath("/");redirect(path+(ok?"?saved=1":"?error=1"));}
function date(v:string){return /^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;}
export async function savePerson(f:FormData){
 const {supabase:s}=await requireCatalogAdmin();
 const id=val(f,"id"),name=val(f,"name"),biography=val(f,"biography"),photo_url=val(f,"photo_url"),birth_date=val(f,"birth_date"),death_date=val(f,"death_date");
 const path="/admin/people/"+(uuid.test(id)?id:"new");
 const by=val(f,"birth_year"),dy=val(f,"death_year");
 if((id&&!uuid.test(id))||!name||name.length>250||biography.length>24000||photo_url.length>2000||!validUrl(photo_url)||(birth_date&&!date(birth_date))||(death_date&&!date(death_date))||[by,dy].some(y=>y&&(!/^\d{4}$/.test(y)||Number(y)>new Date().getFullYear()||Number(y)<1000)))finish(path,false);
 const birth_year=birth_date?Number(birth_date.slice(0,4)):by?Number(by):null,death_year=death_date?Number(death_date.slice(0,4)):dy?Number(dy):null;
 if((birth_year!==null&&death_year!==null&&death_year<birth_year)||(birth_date&&death_date&&death_date<birth_date)||(birth_date&&by&&Number(by)!==birth_year)||(death_date&&dy&&Number(dy)!==death_year))finish(path,false);
 const payload={name,biography:biography||null,photo_url:photo_url||null,birth_date:birth_date||null,death_date:death_date||null,birth_year,death_year};
 const r=id?await s.from("people").update(payload).eq("id",id).select("id").maybeSingle():await s.from("people").insert({...payload,person_id:"OMH-P-"+randomUUID()}).select("id").single();
 if(r.error||!r.data)finish(path,false);revalidatePath("/people/"+r.data!.id);finish("/admin/people/"+r.data!.id,true);
}
export async function addCredit(f:FormData){
 const {supabase:s}=await requireCatalogAdmin();const movie=val(f,"movie"),person=val(f,"person"),type=val(f,"type"),role=val(f,"role"),character=val(f,"character");
 if(!uuid.test(movie)||!uuid.test(person)||!type||type.length>100||role.length>150||character.length>250)finish("/admin/credits",false);
 const {error}=await s.rpc("omh_admin_add_credit",{p_movie:movie,p_person:person,p_type:type,p_role:role||null,p_character:character||null});revalidatePath("/movies/"+movie);revalidatePath("/people/"+person);finish("/admin/credits",!error);
}
export async function addAwardEvent(f:FormData){
 const {supabase:s}=await requireCatalogAdmin();const organization=val(f,"organization"),event_name=val(f,"event_name"),year=val(f,"year"),event_year=Number(year);
 if(!organization||organization.length>100||!event_name||event_name.length>250||!/^\d{4}$/.test(year)||event_year<1800||event_year>new Date().getFullYear()+2)finish("/admin/awards",false);
 const existing=await s.from("award_events").select("id").eq("organization",organization).eq("event_name",event_name).eq("event_year",event_year).limit(1);
 if(existing.error||existing.data?.length)finish("/admin/awards",false);
 const {error}=await s.from("award_events").insert({organization,event_name,event_year});finish("/admin/awards",!error);
}
export async function addAward(f:FormData){
 const {supabase:s}=await requireCatalogAdmin();const movie_id=val(f,"movie"),award_event_id=val(f,"event"),category=val(f,"category"),result=val(f,"result"),recipient=val(f,"recipient"),source_url=val(f,"source_url"),verification_notes=val(f,"notes");
 if(!uuid.test(movie_id)||!uuid.test(award_event_id)||!category||category.length>250||!["Won","Nominated","Selected","Honorary"].includes(result)||recipient.length>500||source_url.length>2000||!validUrl(source_url)||verification_notes.length>2000)finish("/admin/awards",false);
 let check=s.from("movie_awards").select("id").eq("movie_id",movie_id).eq("award_event_id",award_event_id).eq("category",category).eq("result",result);check=recipient?check.eq("recipient",recipient):check.is("recipient",null);
 const existing=await check.limit(1);if(existing.error||existing.data?.length)finish("/admin/awards",false);
 const {error}=await s.from("movie_awards").insert({movie_id,award_event_id,category,result,recipient:recipient||null,source_url:source_url||null,verification_notes:verification_notes||null,verification_status:"pending"});revalidatePath("/movies/"+movie_id);finish("/admin/awards",!error);
}
