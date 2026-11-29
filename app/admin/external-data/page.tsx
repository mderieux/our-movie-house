import Link from "next/link";
import {requireCatalogAdmin} from "../access";
import {filmDetails,personDetails,commonsReview} from "../../lib/wikidata";
import {registryEntries,REGISTRY_URL} from "../../lib/registry";
import {tmdbReady} from "../../lib/tmdb";
export default async function ExternalData({searchParams}:{searchParams:Promise<{check?:string}>}){
 const {supabase:s}=await requireCatalogAdmin();const p=await searchParams;
 const [movies,people,linkedMovies,linkedPeople,movieImages,personImages,credits,history,duplicates,registry]=await Promise.all([
 s.from("movies").select("id",{count:"exact",head:true}),
 s.from("people").select("id",{count:"exact",head:true}),
 s.from("movies").select("id",{count:"exact",head:true}).not("wikidata_id","is",null),
 s.from("people").select("id",{count:"exact",head:true}).not("wikidata_id","is",null),
 s.from("movies").select("id",{count:"exact",head:true}).not("commons_image_credit","is",null),
 s.from("people").select("id",{count:"exact",head:true}).not("commons_image_credit","is",null),
 s.from("omh_wikidata_credit_sources").select("movie_id",{count:"exact",head:true}),
 s.from("omh_latest_history_reviews").select("id",{count:"exact",head:true}).eq("current_status","verified"),
 s.from("omh_duplicate_reviews").select("id",{count:"exact",head:true}),
 s.from("movie_awards").select("id,event:award_events!inner(organization,event_name)",{count:"exact",head:true}).eq("category","National Film Registry induction").eq("event.organization","Library of Congress").eq("event.event_name","National Film Registry")
 ]);
 const count=(r:{error:unknown;count:number|null})=>r.error?"Unavailable":String(r.count??0);
 const [recentMovies,recentPeople,recentCredits]=await Promise.all([
 s.from("movies").select("id,title,wikidata_id,wikidata_checked_at,wikidata_imported_fields").not("wikidata_checked_at","is",null).order("wikidata_checked_at",{ascending:false}).order("id").limit(10),
 s.from("people").select("id,name,wikidata_id,wikidata_checked_at,wikidata_imported_fields").not("wikidata_checked_at","is",null).order("wikidata_checked_at",{ascending:false}).order("id").limit(10),
 s.from("omh_wikidata_credit_sources").select("movie_id,person_id,movie_qid,person_qid,credit_role,checked_at").order("checked_at",{ascending:false}).order("movie_id").limit(10)
 ]);
 const recent=[...(recentMovies.data??[]).map(r=>({id:r.id,name:r.title,kind:"movie",qid:r.wikidata_id,checked:r.wikidata_checked_at,fields:r.wikidata_imported_fields})),...(recentPeople.data??[]).map(r=>({id:r.id,name:r.name,kind:"person",qid:r.wikidata_id,checked:r.wikidata_checked_at,fields:r.wikidata_imported_fields}))].sort((a,b)=>String(b.checked).localeCompare(String(a.checked))).slice(0,15);
 let checkMessage="";
 if(p.check==="wikidata"){try{const [film,person]=await Promise.all([filmDetails("Q132689"),personDetails("Q16390")]);checkMessage="Wikidata returned a film ("+film.title+") and a human ("+person.name+"). No records were written.";}catch{checkMessage="Wikidata test unavailable or sample validation failed. No records were written.";}}
 if(p.check==="commons"){try{const sample=await commonsReview("Example.jpg");checkMessage=sample?"Commons file metadata returned; a response does not constitute a license approval.":"Commons file lookup returned no record.";}catch{checkMessage="Commons test unavailable. No records were written.";}}
 if(p.check==="registry"){try{const entries=await registryEntries();checkMessage="Official listing parsed: "+entries.length+" eligible unique entries. No records were written.";}catch{checkMessage="Official listing retrieval or parsing failed. Use manual review.";}}
 return <main className="section"><div className="container"><Link href="/admin" className="back-link">← Catalog Management</Link><h1 className="omh-page-title">External Data Management Center</h1><p>Manage sources, review coverage, test connections and inspect recent source-linked updates. No provider runs automatically and no check writes to the catalog.</p>
 <div className="omh-stat-grid">{[["Catalog films",count(movies)],["Wikidata-linked films",count(linkedMovies)],["Catalog people",count(people)],["Wikidata-linked people",count(linkedPeople)],["Reviewed movie images",count(movieImages)],["Reviewed person images",count(personImages)],["Imported credits",count(credits)],["Current verified fields",count(history)],["Duplicate review entries",count(duplicates)],["Registry records",count(registry)]].map(([label,n])=><div className="omh-stat" key={label}><small>{label}</small><strong>{n}</strong></div>)}</div>
 {checkMessage&&<p role="status">{checkMessage}</p>}
 <section className="account-card"><h2>Source connections</h2>
 <div className="omh-list-row"><div><h3>Wikidata</h3><p>CC0 structured metadata; no key required. Administrator-reviewed imports only.</p><a href="https://www.wikidata.org/wiki/Wikidata:Licensing">Source terms</a></div><div className="omh-admin-actions"><Link href="/admin/external-data?check=wikidata">Test connection</Link><Link href="/admin/wikidata">Movies</Link><Link href="/admin/wikidata/people">People</Link><Link href="/admin/wikidata/credits">Credits</Link></div></div>
 <div className="omh-list-row"><div><h3>Wikimedia Commons</h3><p>File-specific licenses and creator attribution. Manual rights review before approval.</p><a href="https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia">Reuse guidance</a></div><div className="omh-admin-actions"><Link href="/admin/external-data?check=commons">Test connection</Link><Link href="/admin/wikidata/images">Review images</Link><Link href="/image-credits">Public credits</Link></div></div>
 <div className="omh-list-row"><div><h3>Library of Congress</h3><p>National Film Registry listing; exact matching and manual fallback. Recognition does not imply image or film reuse permission.</p><a href={REGISTRY_URL}>Official listing</a></div><div className="omh-admin-actions"><Link href="/admin/external-data?check=registry">Test listing</Link><Link href="/admin/registry">Review registry</Link></div></div>
 <div className="omh-list-row"><div><h3>TMDB</h3><p>{tmdbReady()?"Credentials and licensing flag configured; verify terms before use.":"Inactive: licensing and credentials not configured."}</p></div><Link href="/admin/metadata">Provider settings</Link></div></section>
 <section className="account-card"><h2>Catalog quality and evidence</h2><div className="omh-link-grid"><Link href="/admin/enrichment">Missing metadata queue →</Link><Link href="/admin/history">Historical evidence →</Link><Link href="/admin/duplicates">Duplicate and credit review →</Link><Link href="/admin/quality">Data quality reports →</Link><Link href="/admin/import">CSV import →</Link><Link href="/admin/activity">Catalog activity log →</Link></div></section>
 <section className="account-card"><h2>Recently linked or reviewed metadata</h2><p>Latest source check per record, not a complete import log. Imported fields are provenance markers, not guarantees of current accuracy.</p>{(recentMovies.error||recentPeople.error)?<p role="alert">Some metadata history unavailable.</p>:null}{recent.map(r=><div className="omh-list-row" key={r.kind+r.id}><div><Link href={(r.kind==="movie"?"/admin/movies/":"/admin/people/")+r.id}>{r.name}</Link><p>{r.checked?.slice(0,10)??"Unknown date"} · {r.qid} · {(r.fields??[]).join(", ")||"Source linked, no new fields"}</p></div>{r.qid&&<a href={"https://www.wikidata.org/wiki/"+r.qid}>Source ↗</a>}</div>)}{!recent.length&&<p>No linked source records to display.</p>}</section>
 <section className="account-card"><h2>Recently approved Wikidata credits</h2>{recentCredits.error?<p role="alert">Credit history unavailable.</p>:(recentCredits.data??[]).map(r=><div key={r.movie_id+r.person_id+r.credit_role} className="omh-list-row"><div><Link href={"/admin/wikidata/credits?movie="+r.movie_id}>{r.movie_qid}</Link> · <Link href={"/admin/people/"+r.person_id}>{r.person_qid}</Link><p>{r.credit_role} · {r.checked_at?.slice(0,10)}</p></div></div>)}{!recentCredits.error&&!recentCredits.data?.length&&<p>No imported credits yet.</p>}</section></div></main>;
}
