"use server";
import {requireCatalogAdmin} from "../../access";
import {uuidPattern} from "../../../lib/seo";

const columns="id,person_id,source_url,creator,status,notes,created_at";
const statuses=["permission_pending","written_permission","fair_use_review","restricted"];
export async function getPermissionRecords(){
 const {supabase}=await requireCatalogAdmin();
 const {data,error}=await supabase.from("omh_photo_permission_queue").select(columns).order("created_at",{ascending:false}).limit(100);
 const rows=data??[];
 const ids=[...new Set(rows.map(r=>r.person_id))];
 const people=ids.length?await supabase.from("people").select("id,name").in("id",ids):{data:[],error:null};
 const names=new Map((people.data??[]).map(p=>[p.id,p.name]));
 return {rows:rows.map(r=>({...r,name:names.get(r.person_id)??"Catalog person"})),error:!!(error||people.error)};
}
export async function findPermissionPeople(query:string){
 const {supabase}=await requireCatalogAdmin();
 const q=query.trim().slice(0,180);
 if(q.length<2)return [];
 const pattern="%"+q.replace(/[\\%_]/g,x=>"\\"+x)+"%";
 const {data,error}=await supabase.from("people").select("id,name,birth_year").ilike("name",pattern).order("name").limit(15);
 if(error)throw new Error("Catalog search unavailable");
 return data??[];
}
export async function savePermissionCandidate(f:FormData){
 const {supabase}=await requireCatalogAdmin();
 const person=String(f.get("person")??""),source=String(f.get("source")??"").trim(),creator=String(f.get("creator")??"").trim(),notes=String(f.get("notes")??"").trim();
 let u:URL;try{u=new URL(source);}catch{return {ok:false,message:"Enter a valid HTTPS source link."};}
 if(!uuidPattern.test(person)||u.protocol!=="https:"||u.username||u.password||source.length>2000||!creator||creator.length>500||notes.length>8000)return {ok:false,message:"Select a person, enter a source and creator, and check the field lengths."};
 const {data,error}=await supabase.from("people").select("id,name").eq("id",person).single();
 if(error||!data)return {ok:false,message:"The selected person was not found."};
 const saved=await supabase.from("omh_photo_permission_queue").insert({person_id:person,source_url:u.href,creator,notes,status:"permission_pending"}).select(columns).single();
 if(saved.error||!saved.data)return {ok:false,message:saved.error?.code==="23505"?"This source is already recorded for this person.":"Could not save the candidate. Please try again."};
 return {ok:true,message:"Candidate saved privately.",row:{...saved.data,name:data.name}};
}
export async function savePermissionReview(f:FormData){
 const {supabase}=await requireCatalogAdmin();
 const id=String(f.get("id")??""),status=String(f.get("status")??""),notes=String(f.get("notes")??"").trim();
 if(!uuidPattern.test(id)||!statuses.includes(status)||notes.length>8000)return {ok:false,message:"Check the status and notes."};
 if((status==="written_permission"||status==="fair_use_review")&&!notes)return {ok:false,message:"Add the permission conditions or review rationale first."};
 const {data,error}=await supabase.from("omh_photo_permission_queue").update({status,notes}).eq("id",id).select(columns).single();
 if(error||!data)return {ok:false,message:"Could not save the review. Please try again."};
 return {ok:true,message:"Review saved. No public image changed.",row:data};
}
