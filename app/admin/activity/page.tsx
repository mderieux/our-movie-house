import Link from "next/link";
import {requireCatalogAdmin} from "../access";
export const dynamic="force-dynamic";
const areas={
 movies:"Movies",people:"People",movie_cast:"Cast",movie_credits:"Credits",movie_awards:"Awards",award_events:"Award events",
 omh_featured_film:"Featured film",omh_site_settings:"Website settings",omh_catalog_reports:"Report reviews",
 omh_duplicate_reviews:"Duplicate reviews",omh_history_reviews:"Historical reviews",omh_editorial_collections:"Editorial collections",
 omh_editorial_collection_items:"Collection items",omh_catalog_publication_settings:"Publication settings",
 omh_publication_requests:"Publication decisions",omh_monthly_ballots:"Monthly ballots",omh_polls:"Community polls",omh_poll_options:"Poll options"
} as const;
type Params={page?:string;area?:string;operation?:string;actor?:string;period?:string};
const operations=["INSERT","UPDATE","DELETE"];
const periods=[["7","Last 7 days"],["30","Last 30 days"],["90","Last 90 days"]];
export default async function Activity({searchParams}:{searchParams:Promise<Params>}){
 const {supabase:s}=await requireCatalogAdmin();
 const p=await searchParams;
 const area=typeof p.area==="string"&&Object.prototype.hasOwnProperty.call(areas,p.area)?p.area:"";
 const operation=typeof p.operation==="string"&&operations.includes(p.operation)?p.operation:"";
 const actor=p.actor==="system"||p.actor==="account"?p.actor:"";
 const period=typeof p.period==="string"&&periods.some(([value])=>value===p.period)?p.period:"";
 const page=Math.max(1,Math.min(10000,Math.floor(Number(p.page)||1))),size=50;
 let query=s.from("omh_admin_activity").select("id,actor_id,entity_table,entity_id,operation,occurred_at",{count:"exact"});
 if(area)query=query.eq("entity_table",area);
 if(operation)query=query.eq("operation",operation);
 if(actor==="system")query=query.is("actor_id",null);
 if(actor==="account")query=query.not("actor_id","is",null);
 if(period)query=query.gte("occurred_at",new Date(Date.now()-Number(period)*86400000).toISOString());
 const {data,error,count}=await query.order("occurred_at",{ascending:false}).order("id").range((page-1)*size,page*size-1);
 const href=(n:number)=>"/admin/activity?"+new URLSearchParams({area,operation,actor,period,page:String(n)}).toString();
 const label=(table:string)=>areas[table as keyof typeof areas]??table;
 const stamp=(value:string)=>{const d=new Date(value);return Number.isNaN(d.getTime())?value:d.toISOString().replace("T"," ").slice(0,19)+" UTC";};
 return <main className="section"><div className="container">
 <Link className="back-link" href="/admin">← Administration Center</Link>
 <div className="eyebrow">Restricted administration</div><h1 className="omh-page-title">Administration Activity</h1>
 <p className="account-intro">Database-recorded changes to catalog and administration records. Logs contain identifiers and operations, not private member content, passwords or before-and-after values. A system actor means no authenticated account was recorded.</p>
 <form method="get" action="/admin/activity" className="account-form">
 <label>Area<select name="area" defaultValue={area}><option value="">All areas</option>{Object.entries(areas).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <label>Operation<select name="operation" defaultValue={operation}><option value="">All operations</option>{operations.map(o=><option key={o} value={o}>{o==="INSERT"?"Created":o==="UPDATE"?"Updated":"Deleted"}</option>)}</select></label>
 <label>Actor<select name="actor" defaultValue={actor}><option value="">All actors</option><option value="account">Authenticated account</option><option value="system">Database / system</option></select></label>
 <label>Period<select name="period" defaultValue={period}><option value="">All time</option>{periods.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <div className="omh-admin-actions"><button className="button-primary" type="submit">Apply filters</button><Link className="button-secondary" href="/admin/activity">Clear filters</Link></div>
 </form>
 {error?<p role="alert">Activity unavailable.</p>:<><p>{count??0} matching operations</p>{!(data??[]).length?<p>No recorded changes match this page and filters.</p>:<><p className="omh-mobile-table-note">Swipe sideways to see all activity columns.</p><div className="omh-admin-scroll-table" role="region" aria-label="Administration activity records" tabIndex={0} style={{overflowX:"auto"}}><table className="omh-admin-table"><thead><tr><th>UTC date</th><th>Operation</th><th>Area</th><th>Record ID</th><th>Actor ID</th></tr></thead><tbody>{(data??[]).map(r=><tr key={r.id}><td><time dateTime={r.occurred_at}>{stamp(r.occurred_at)}</time></td><td>{r.operation}</td><td>{label(r.entity_table)}</td><td>{r.entity_id??"—"}</td><td>{r.actor_id??"Database / system"}</td></tr>)}</tbody></table></div></>}
 <nav className="omh-admin-actions" aria-label="Activity pages">{page>1&&<Link href={href(page-1)}>Previous</Link>}{(count??0)>page*size&&<Link href={href(page+1)}>Next</Link>}</nav></>}
 </div></main>;
}
