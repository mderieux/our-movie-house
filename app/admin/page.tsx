import Link from "next/link";
import {requireCatalogAdmin} from "./access";
export const dynamic="force-dynamic";
export default async function AdminPage({searchParams}:{searchParams:Promise<{q?:string;page?:string}>}){
 const {supabase}=await requireCatalogAdmin();const params=await searchParams;
 const q=typeof params.q==="string"?params.q.trim().slice(0,100):"";
 const page=Math.max(1,Math.min(10000,Math.floor(Number(params.page)||1)));
 const size=40;
 let query=supabase.from("movies").select("id,title,release_year,runtime_minutes,poster_url",{count:"exact"}).order("title").order("id");
 if(q)query=query.ilike("title","%"+q.replace(/[\\%_]/g,c=>"\\"+c)+"%");
 const [catalog,movies,people,awards]=await Promise.all([query.range((page-1)*size,page*size-1),supabase.from("movies").select("id",{count:"exact",head:true}),supabase.from("people").select("id",{count:"exact",head:true}),supabase.from("movie_awards").select("id",{count:"exact",head:true})]);
 const stats=[["Movies",movies],["People",people],["Award records",awards]] as const;
 const href=(n:number)=>"/admin?"+new URLSearchParams({q,page:String(n)}).toString();
 return <main className="section"><div className="container"><Link href="/" className="back-link">← Home</Link><div className="eyebrow">Restricted administration</div><h1 className="omh-page-title">Catalog Management</h1><p className="account-intro">Manage the film catalog without changing member ratings or personal records.</p>
 <div className="omh-stat-grid">{stats.map(([label,r])=><div className="omh-stat" key={label}><span className="detail-label">{label}</span><strong>{r.error?"—":r.count??0}</strong></div>)}</div>
 <div className="omh-link-grid"><Link href="/admin/people">Manage People →</Link><Link href="/admin/credits">Manage Cast &amp; Crew →</Link><Link href="/admin/awards">Manage Awards →</Link><Link href="/admin/import">CSV Import Center →</Link><Link href="/admin/wikidata">Wikidata Movie Import →</Link><Link href="/admin/wikidata/people">Wikidata People Import →</Link><Link href="/admin/wikidata/credits">Review Wikidata Credits →</Link><Link href="/admin/wikidata/images">Poster &amp; Photo Licensing →</Link><Link href="/admin/metadata">TMDB (license setup required) →</Link><Link href="/admin/quality">Data Quality Reports →</Link><Link href="/admin/enrichment">Catalog Enrichment →</Link><Link href="/admin/registry">National Film Registry Review →</Link><Link href="/admin/history">Historical Accuracy Dashboard →</Link><Link href="/admin/featured">Featured Film →</Link><Link href="/admin/collections">Editorial Collections →</Link><Link href="/admin/monthly">Movie of the Month →</Link><Link href="/admin/polls">Community Polls →</Link><Link href="/admin/members">Member Directory →</Link><Link href="/admin/activity">Activity Log →</Link><Link href="/admin/settings">Website Settings →</Link><Link href="/admin/reports">Reported Content →</Link></div>
 <section className="omh-dashboard-section"><div className="omh-section-heading"><h2>Movie catalog</h2><Link href="/admin/movies/new" className="button-primary">Add a movie</Link></div>
 <form action="/admin" method="get" className="account-form"><label htmlFor="catalogSearch">Search titles</label><input id="catalogSearch" name="q" type="search" maxLength={100} defaultValue={q}/><button type="submit" className="button-secondary">Search</button></form>
 {catalog.error?<p role="alert">Catalog unavailable.</p>:<><p className="collection-count">{catalog.count??0} matching titles</p>{(catalog.data??[]).map(m=><div className="omh-list-row" key={m.id}><div><strong>{m.title}</strong><p className="detail-muted">{m.release_year??"Year unknown"} · {m.runtime_minutes??"Unknown"} min{!m.poster_url?" · No poster":""}</p></div><div className="omh-admin-actions"><Link href={"/movies/"+m.id} className="button-secondary">View</Link><Link href={"/admin/movies/"+m.id} className="button-primary">Edit</Link></div></div>)}<nav className="omh-admin-actions" aria-label="Catalog pages">{page>1&&<Link href={href(page-1)}>Previous</Link>}{(catalog.count??0)>page*size&&<Link href={href(page+1)}>Next</Link>}</nav></>}
 </section></div></main>;
}
