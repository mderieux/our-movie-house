import Link from "next/link";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../../../access";
import {uuidPattern} from "../../../../lib/seo";

const route="/admin/wikidata/images/permissions";
const statuses=[["permission_pending","Permission pending"],["written_permission","Written permission received"],["fair_use_review","Fair use — review required"],["restricted","Restricted"]] as const;
async function addCandidate(f:FormData){
 "use server";
 const {supabase}=await requireCatalogAdmin();
 const name=String(f.get("name")??"").trim(),source=String(f.get("source")??"").trim(),creator=String(f.get("creator")??"").trim(),notes=String(f.get("notes")??"").trim();
 let u:URL;try{u=new URL(source);}catch{redirect(route+"?error=1");}
 if(u.protocol!=="https:"||u.username||u.password||source.length>2000||!name||name.length>180||!creator||creator.length>500||notes.length>8000)redirect(route+"?error=1");
 const {data,error}=await supabase.from("people").select("id").eq("name",name).limit(2);
 if(error||data?.length!==1)redirect(route+"?error=1");
 const saved=await supabase.from("omh_photo_permission_queue").insert({person_id:data[0].id,source_url:u.href,creator,notes,status:"permission_pending"});
 revalidatePath(route);redirect(route+(saved.error?"?error=1":"?saved=1"));
}
async function updateCandidate(f:FormData){
 "use server";
 const {supabase}=await requireCatalogAdmin();
 const id=String(f.get("id")??""),status=String(f.get("status")??""),notes=String(f.get("notes")??"").trim();
 if(!uuidPattern.test(id)||!statuses.some(([s])=>s===status)||notes.length>8000||(status==="written_permission"&&!notes))redirect(route+"?error=1");
 const {error}=await supabase.from("omh_photo_permission_queue").update({status,notes}).eq("id",id).select("id").single();
 revalidatePath(route);redirect(route+(error?"?error=1":"?saved=1"));
}
export default async function Page({searchParams}:{searchParams:Promise<{saved?:string;error?:string}>}){
 const {supabase}=await requireCatalogAdmin();const params=await searchParams;
 const {data,error}=await supabase.from("omh_photo_permission_queue").select("id,person_id,source_url,creator,status,notes,created_at").order("created_at",{ascending:false}).limit(100);
 const rows=data??[];
 const ids=[...new Set(rows.map(r=>r.person_id))];
 const people=ids.length?await supabase.from("people").select("id,name").in("id",ids):{data:[],error:null};
 const names=new Map((people.data??[]).map(p=>[p.id,p.name]));
 return <main className="section"><div className="container">
 <Link className="back-link" href="/admin/wikidata/images?kind=person&amp;filter=all">← Poster &amp; Photo Licensing</Link>
 <h1 className="omh-page-title">Photograph permission queue</h1>
 <p>Keep candidate sources and rights decisions here without publishing images. Permission or fair-use review does not automatically authorize publication. Save written authorization and its scope in your records before considering publication.</p>
 {params.saved&&<p role="status">Permission record saved. No public photograph changed.</p>}
 {(params.error||error||people.error)&&<p role="alert">An operation was unavailable or rejected. Check the exact catalog name, source and notes.</p>}
 <details className="account-card"><summary>Add a photograph candidate</summary><form action={addCandidate} className="account-form">
 <label>Exact catalog person name<input name="name" required maxLength={180}/></label>
 <label>HTTPS source record URL<input name="source" type="url" required maxLength={2000}/></label>
 <label>Photographer or creator<input name="creator" required maxLength={500}/></label>
 <label>Rights and permission notes<textarea name="notes" maxLength={8000}/></label>
 <button className="button-primary">Save unpublished candidate</button></form></details>
 <h2>Permission records</h2><p className="detail-muted">Showing up to 100 most recent candidates. Existing public photographs are unchanged.</p>
 {!rows.length&&!error&&<p>No candidates recorded.</p>}
 {rows.map(r=><article key={r.id} className="account-card"><h3>{names.get(r.person_id)??"Catalog person"}</h3><p>{r.creator} · {statuses.find(([s])=>s===r.status)?.[1]??r.status}</p><p><a href={r.source_url} target="_blank" rel="noopener noreferrer">Open archival source ↗</a></p>
 <form action={updateCandidate} className="account-form"><input type="hidden" name="id" value={r.id}/>
 <label>Rights status<select name="status" defaultValue={r.status}>{statuses.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
 <label>Rights notes, permission conditions or review rationale<textarea name="notes" defaultValue={r.notes} maxLength={8000}/></label>
 <button className="button-secondary">Save review status</button></form></article>)}
 </div></main>;
}
