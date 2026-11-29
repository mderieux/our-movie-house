import Link from "next/link";
import {requireCatalogAdmin} from "../access";
export default async function Members({searchParams}:{searchParams:Promise<{q?:string;page?:string}>}){
 const {supabase:s}=await requireCatalogAdmin();const p=await searchParams;const q=typeof p.q==="string"?p.q.trim().slice(0,100):"";const page=Math.max(1,Math.min(10000,Math.floor(Number(p.page)||1)));const size=50;
 let query=s.from("profiles").select("id,display_name",{count:"exact"}).order("display_name").order("id");
 if(q)query=query.ilike("display_name","%"+q.replace(/[\\%_]/g,c=>"\\"+c)+"%");
 const {data,error,count}=await query.range((page-1)*size,page*size-1);
 const href=(n:number)=>"/admin/members?"+new URLSearchParams({q,page:String(n)});
 return <main className="section"><div className="container"><Link className="back-link" href="/admin">← Catalog Management</Link><h1 className="omh-page-title">Member Directory</h1><p>Read-only directory of registered profiles. Email addresses, credentials, private ratings, diaries and lists are not displayed. Account suspensions and role assignment are not supported here.</p><form method="get" action="/admin/members" className="account-form"><label>Search display name<input name="q" maxLength={100} defaultValue={q}/></label><button className="button-secondary">Search</button></form>{error?<p role="alert">Member directory unavailable.</p>:<><p>{count??0} matching profiles</p>{(data??[]).map(r=><div className="omh-list-row" key={r.id}><strong>{r.display_name??"Member"}</strong><Link href={"/members/"+r.id}>View shared profile →</Link></div>)}<nav className="omh-admin-actions" aria-label="Member pages">{page>1&&<Link href={href(page-1)}>Previous</Link>}{(count??0)>page*size&&<Link href={href(page+1)}>Next</Link>}</nav></>}</div></main>;
}
