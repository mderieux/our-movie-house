"use server";
import {requireCatalogAdmin} from "../../access";
import {uuidPattern} from "../../../lib/seo";

const columns="id,person_id,movie_id,source_url,creator,status,notes,created_at,fair_use_assessment";
const statuses=["permission_pending","written_permission","fair_use_review","restricted"];
export async function getPermissionRecords(){
 const {supabase}=await requireCatalogAdmin();
 const {data,error}=await supabase.from("omh_photo_permission_queue").select(columns).order("created_at",{ascending:false}).limit(100);
 const rows=data??[];
 const ids=[...new Set(rows.map(r=>r.person_id).filter(Boolean))];
 const movieIds=[...new Set(rows.map(r=>r.movie_id).filter(Boolean))];
 const people=ids.length?await supabase.from("people").select("id,name").in("id",ids):{data:[],error:null};
 const names=new Map((people.data??[]).map(p=>[p.id,p.name]));
 const movies=movieIds.length?await supabase.from("movies").select("id,title").in("id",movieIds):{data:[],error:null};
 const titles=new Map((movies.data??[]).map(m=>[m.id,m.title]));
 return {rows:rows.map(r=>({...r,name:r.movie_id?(titles.get(r.movie_id)??"Catalog movie"):(names.get(r.person_id)??"Catalog person")})),error:!!(error||people.error||movies.error)};
}
export async function findPermissionPeople(query:string,kind:"person"|"movie"="person"){
 const {supabase}=await requireCatalogAdmin();
 const q=query.trim().slice(0,180);
 if(q.length<2)return [];
 const pattern="%"+q.replace(/[\\%_]/g,x=>"\\"+x)+"%";
 if(kind==="movie"){const {data,error}=await supabase.from("movies").select("id,title,release_year").ilike("title",pattern).order("title").limit(15);if(error)throw new Error("Movie search unavailable");return (data??[]).map(r=>({id:r.id,name:r.title,birth_year:r.release_year}));}
 const {data,error}=await supabase.from("people").select("id,name,birth_year").ilike("name",pattern).order("name").limit(15);
 if(error)throw new Error("Catalog search unavailable");
 return data??[];
}
export async function savePermissionCandidate(f:FormData){
 const {supabase}=await requireCatalogAdmin();
 const person=String(f.get("person")??""),kind=String(f.get("kind")??"person"),source=String(f.get("source")??"").trim(),creator=String(f.get("creator")??"").trim(),notes=String(f.get("notes")??"").trim();
 let u:URL;try{u=new URL(source);}catch{return {ok:false,message:"Enter a valid HTTPS source link."};}
 if(!["person","movie"].includes(kind)||!uuidPattern.test(person)||u.protocol!=="https:"||u.username||u.password||source.length>2000||!creator||creator.length>500||notes.length>8000)return {ok:false,message:"Select a catalog record, enter a source and creator, and check the field lengths."};
 const target=kind==="movie"?await supabase.from("movies").select("id,title").eq("id",person).single():await supabase.from("people").select("id,name").eq("id",person).single();
 if(target.error||!target.data)return {ok:false,message:"The selected catalog record was not found."};
 const name="title" in target.data?target.data.title:target.data.name;
 const saved=await supabase.from("omh_photo_permission_queue").insert({person_id:kind==="person"?person:null,movie_id:kind==="movie"?person:null,source_url:u.href,creator,notes,status:"permission_pending"}).select(columns).single();
 if(saved.error||!saved.data)return {ok:false,message:saved.error?.code==="23505"?"This source is already recorded for this item.":"Could not save the candidate. Please try again."};
 return {ok:true,message:"Candidate saved privately.",row:{...saved.data,name}};
}
export async function savePermissionReview(f:FormData){
 const {supabase}=await requireCatalogAdmin();
 const id=String(f.get("id")??""),status=String(f.get("status")??""),notes=String(f.get("notes")??"").trim();
 if(!uuidPattern.test(id)||!statuses.includes(status)||notes.length>8000)return {ok:false,message:"Check the status and notes."};
 if((status==="written_permission"||status==="fair_use_review")&&!notes)return {ok:false,message:"Add the permission conditions or review rationale first."};
 const assessment=Object.fromEntries(["alternatives","purpose","nature","amount","market","rights_holder","reviewer"].map(key=>[key,String(f.get(key)??"").trim()]));
 const decision=String(f.get("decision")??"pending");
 if(!["pending","permission","alternative","reject","publication_review"].includes(decision))return {ok:false,message:"Choose a valid review decision."};
 if(decision==="publication_review"&&(!Object.values(assessment).every(v=>v.trim())||!notes))return {ok:false,message:"Complete the seven assessment sections and review notes before marking ready for publication review."};
 if(Object.values(assessment).some(v=>v.length>1800))return {ok:false,message:"Keep each assessment field within 1,800 characters."};
 const {data,error}=await supabase.from("omh_photo_permission_queue").update({status,notes,fair_use_assessment:{...assessment,decision}}).eq("id",id).select(columns).single();
 if(error||!data)return {ok:false,message:"Could not save the review. Please try again."};
 return {ok:true,message:"Review saved. No public image changed.",row:data};
}
