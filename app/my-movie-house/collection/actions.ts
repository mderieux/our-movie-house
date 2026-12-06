"use server";
import {after} from "next/server";
import {sendGroupEmails} from "../../lib/group-email";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../../lib/supabase/server";
import {ownershipFormats,uuidPattern,digitalEditionFromForm} from "../../lib/ownership";
const path="/my-movie-house/collection";
const field=(f:FormData,k:string)=>String(f.get(k)??"").trim();
function back(f:FormData,status:string):never{revalidatePath(path);revalidatePath("/my-movie-house");revalidatePath("/");const q=new URLSearchParams({result:status});if(field(f,"mode")==="check")q.set("mode","check");const film=field(f,"film");if(uuidPattern.test(film)){q.set("film",film);revalidatePath("/movies/"+film);}const search=field(f,"q").slice(0,200);if(search)q.set("q",search);const filter=field(f,"filter_format");if(ownershipFormats.some(v=>v===filter))q.set("format",filter);redirect(path+"?"+q.toString()+"#ownership-status");}
async function session(){const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next="+encodeURIComponent(path));return {s,user};}
function readFields(f:FormData){const format=field(f,"format"),edition=digitalEditionFromForm(f,format),quantity=Number(field(f,"quantity")),acquired_on=field(f,"date"),distributor=field(f,"distributor"),barcode=field(f,"barcode"),location=field(f,"location"),notes=field(f,"notes");
 if(!ownershipFormats.some(v=>v===format)||!Number.isInteger(quantity)||quantity<1||quantity>1000||edition===null||distributor.length>120||location.length>120||notes.length>2000||(barcode&&!/^[0-9]{8,14}$/.test(barcode))||(acquired_on&&(!/^\d{4}-\d{2}-\d{2}$/.test(acquired_on)||!Number.isFinite(Date.parse(acquired_on))||new Date(acquired_on).toISOString().slice(0,10)!==acquired_on)))return null;
 return {format,edition:edition||null,quantity,acquired_on:acquired_on||null,distributor:distributor||null,barcode:barcode||null,location:location||null,notes:notes||null};
}
export async function saveEdition(f:FormData){
 const {s,user}=await session();const values=readFields(f),film=field(f,"film"),kind=field(f,"kind"),id=field(f,"edition_id");
 if(!values||!uuidPattern.test(film)||!["catalog","personal"].includes(kind))back(f,"invalid");
 if(id){if(!uuidPattern.test(id))back(f,"invalid");const {data,error}=await s.from("omh_owned_editions").update(values).eq("id",id).eq("user_id",user.id).eq(kind==="catalog"?"movie_id":"personal_film_id",film).select("id").maybeSingle();back(f,!error&&data?"saved":"error");}
 const {error}=await s.from("omh_owned_editions").insert({...values,movie_id:kind==="catalog"?film:null,personal_film_id:kind==="personal"?film:null});if(!error&&kind==="catalog")after(async()=>{try{await sendGroupEmails(user.id);}catch{console.error("Library group email processing failed");}});back(f,error?"error":"saved");
}
export async function updateLegacyEdition(f:FormData){
 const {s,user}=await session();const film=field(f,"film"),format=field(f,"old_format"),edition=digitalEditionFromForm(f,format),date=field(f,"date");
 if(!uuidPattern.test(film)||!ownershipFormats.some(v=>v===format)||edition===null||(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)))back(f,"invalid");
 const {data,error}=await s.from("omh_owned_movies").update({edition:edition||null,acquired_on:date||null}).eq("user_id",user.id).eq("movie_id",film).eq("format",format).select("movie_id").maybeSingle();back(f,!error&&data?"saved":"error");
}
export async function removeEdition(f:FormData){
 const {s,user}=await session();const id=field(f,"edition_id"),film=field(f,"film"),format=field(f,"old_format");if(f.get("confirm")!=="yes"||!uuidPattern.test(film))back(f,"invalid");
 if(id){if(!uuidPattern.test(id))back(f,"invalid");const {data,error}=await s.from("omh_owned_editions").delete().eq("user_id",user.id).eq("id",id).select("id").maybeSingle();back(f,!error&&data?"removed":"error");}
 if(!ownershipFormats.some(v=>v===format))back(f,"invalid");const {data,error}=await s.from("omh_owned_movies").delete().eq("user_id",user.id).eq("movie_id",film).eq("format",format).select("movie_id").maybeSingle();back(f,!error&&data?"removed":"error");
}
export async function addPrivateFilm(f:FormData){
 const {s,user}=await session();const title=field(f,"title"),year=Number(field(f,"year"));
 if(!title||title.length>200||!Number.isInteger(year)||year<1880||year>2100)back(f,"invalid");
 const literal=title.replace(/[\\%_]/g,c=>"\\"+c);
 const matches=await s.from("movies").select("id").ilike("title",literal).eq("release_year",year).limit(2);
 if(matches.error)back(f,"error");if(matches.data?.length===1){f.set("film",matches.data[0].id);f.set("mode","check");back(f,"matched");}if((matches.data?.length??0)>1)back(f,"ambiguous");
 const existing=await s.from("omh_personal_films").select("id").eq("user_id",user.id).ilike("title",literal).eq("release_year",year).limit(2);
 if(existing.error)back(f,"error");if(existing.data?.length===1){f.set("film",existing.data[0].id);f.set("mode","check");back(f,"matched");}
 const {data,error}=await s.from("omh_personal_films").insert({title,release_year:year}).select("id").single();
 if(error||!data)back(f,"error");f.set("film",data.id);f.set("mode","check");back(f,"private");
}
