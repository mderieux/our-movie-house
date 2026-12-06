import Link from "next/link";
import PermissionPanel from "./PermissionPanel";
import {getPermissionRecords} from "./permission-actions";
import {requireCatalogAdmin} from "../../access";
export default async function LicensingDashboard(){
 const {supabase}=await requireCatalogAdmin();
 const permissionRecords=await getPermissionRecords();
 const [movies,people,movieDoc,personDoc,movieMissing,personMissing,movieUndocumented,personUndocumented]=await Promise.all([
 supabase.from("movies").select("id",{count:"exact",head:true}),
 supabase.from("people").select("id",{count:"exact",head:true}),
 supabase.from("movies").select("id",{count:"exact",head:true}).not("commons_image_credit","is",null),
 supabase.from("people").select("id",{count:"exact",head:true}).not("commons_image_credit","is",null),
 supabase.from("movies").select("id",{count:"exact",head:true}).or("poster_url.is.null,poster_url.eq."),
 supabase.from("people").select("id",{count:"exact",head:true}).or("photo_url.is.null,photo_url.eq."),
 supabase.from("movies").select("id",{count:"exact",head:true}).is("commons_image_credit",null).not("poster_url","is",null).neq("poster_url",""),
 supabase.from("people").select("id",{count:"exact",head:true}).is("commons_image_credit",null).not("photo_url","is",null).neq("photo_url","")
 ]);
 const groups=[{kind:"movie",label:"Movie posters",total:movies,doc:movieDoc,missing:movieMissing,undocumented:movieUndocumented},{kind:"person",label:"People photographs",total:people,doc:personDoc,missing:personMissing,undocumented:personUndocumented}];
 return <section className="account-card" style={{marginBottom:24}}>
 <h2>Image licensing progress</h2><p className="detail-muted">Counts reflect the full catalog, not only the current search. Documentation is not a guarantee of copyright clearance or image availability.</p>
 <div className="omh-community-grid">{groups.map(g=>{
 const unavailable=[g.total,g.doc,g.missing,g.undocumented].some(x=>x.error||x.count===null);
 const total=g.total.count??0,doc=g.doc.count??0,missing=g.missing.count??0,undocumented=g.undocumented.count??0;
 const pct=total?Math.round(doc/total*1000)/10:0;
 return <article className="account-card" key={g.kind}><h3>{g.label}</h3>{unavailable?<p role="alert">Counts unavailable. Refresh to retry.</p>:<>
 <p><strong>{doc} / {total}</strong> with licensing records ({pct}%)</p><progress value={doc} max={Math.max(total,1)} aria-label={g.label+" with licensing records"} style={{width:"100%",accentColor:"var(--burgundy)"}}/>
 <p>{total-doc} without licensing records</p><p>{missing} without image URLs · {undocumented} existing images without licensing records</p></>}
 <div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:12}}><Link className="button-primary" href={"/admin/wikidata/images?"+new URLSearchParams({kind:g.kind,filter:"unresolved"})}>Review unresolved</Link><Link className="button-secondary" href={"/admin/wikidata/images?"+new URLSearchParams({kind:g.kind,filter:"all"})}>Check all images</Link></div>
 </article>;
 })}</div><PermissionPanel initialRows={permissionRecords.rows} initialError={permissionRecords.error}/></section>;
}
