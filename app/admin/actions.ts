"use server";
import {randomUUID} from "node:crypto";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "./access";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const textFields={title:250,synopsis:24000,setting:4000,major_themes:4000,poster_url:2000,genre_1:100,genre_2:100,central_message:4000,"film_type_color_b&w":100,mpaa_rating:100,production_studio:250,directors_intent:16000,three_interesting_facts:16000} as const;
export async function saveMovie(form:FormData){
 const {supabase}=await requireCatalogAdmin();
 const id=String(form.get("id")??"");
 const destination="/admin/movies/"+(uuid.test(id)?id:"new");
 if(id&&!uuid.test(id))redirect("/admin?error=invalid");
 const payload:Record<string,string|number|null>={};
 for(const [key,max] of Object.entries(textFields)){
  const value=String(form.get(key)??"").trim();
  if(value.length>max||(key==="title"&&!value))redirect(destination+"?error=validation");
  payload[key]=value||null;
 }
 for(const [key,min,max,integer] of [["release_year",1880,new Date().getFullYear()+10,true],["runtime_minutes",1,10000,true],["imdb_rating",0,10,false]] as const){
  const raw=String(form.get(key)??"").trim(),value=Number(raw);
  if(raw&&(!Number.isFinite(value)||value<min||value>max||(integer&&!Number.isInteger(value))))redirect(destination+"?error=validation");
  payload[key]=raw?value:null;
 }
 if(payload.poster_url){try{const url=new URL(String(payload.poster_url));if(url.protocol!=="https:"||url.username||url.password)throw Error("Invalid");}catch{redirect(destination+"?error=poster");}}
 let savedId:string;
 if(id){
  const {data,error}=await supabase.from("movies").update({...payload,updated_at:new Date().toISOString()}).eq("id",id).select("id").maybeSingle();
  if(error||!data)redirect(destination+"?error=save");
  savedId=data.id;
 }else{
  const {data,error}=await supabase.from("movies").insert({...payload,movie_id:"OMH-"+randomUUID()}).select("id").single();
  if(error||!data)redirect(destination+"?error=save");
  savedId=data.id;
 }
 revalidatePath("/");revalidatePath("/rankings");revalidatePath("/admin");revalidatePath("/movies/"+savedId);redirect("/admin/movies/"+savedId+"?saved=1");
}
