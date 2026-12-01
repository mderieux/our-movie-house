import Link from "next/link";
import {requireCatalogAdmin} from "../../access";
import {uuidPattern,} from "../../../lib/seo";
import {filmDetails,validQid} from "../../../lib/wikidata";
import {movieTmdb,tmdbReady,productionStudio} from "../../../lib/tmdb";
type Value=string|number|null;
const norm=(v:Value)=>typeof v==="string"?v.normalize("NFKC").toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g," ").trim():v;
function assess(values:Value[]){
 const present=values.filter(v=>v!==null&&v!=="");
 if(present.length<2)return "Insufficient evidence";
 return new Set(present.map(norm)).size===1?"Available values agree":"Different values — review";
}
export default async function CompareFilm({searchParams}:{searchParams:Promise<{movie?:string}>}){
 const {supabase:s}=await requireCatalogAdmin();const p=await searchParams;
 const id=typeof p.movie==="string"&&uuidPattern.test(p.movie)?p.movie:"";
 if(!id)return <main className="section"><div className="container"><Link href="/admin/history">Select a movie for historical review</Link></div></main>;
 const {data:m,error}=await s.from("movies").select("id,title,release_year,runtime_minutes,genre_1,genre_2,production_studio,wikidata_id,tmdb_id").eq("id",id).maybeSingle();
 if(error||!m)return <main className="section"><div className="container"><Link href="/admin/history">Return to historical review</Link><p role="alert">Film unavailable.</p></div></main>;
 const wikilink=typeof m.wikidata_id==="string"&&validQid(m.wikidata_id),tmdbLinked=Number.isSafeInteger(m.tmdb_id)&&m.tmdb_id>0,ready=tmdbReady();
 const [w,t]=await Promise.allSettled([wikilink?filmDetails(m.wikidata_id):Promise.resolve(null),tmdbLinked&&ready?movieTmdb(m.tmdb_id):Promise.resolve(null)]);
 const wd=w.status==="fulfilled"?w.value:null,td=t.status==="fulfilled"?t.value:null;
 const year=td?.release_date&&/^\d{4}-/.test(td.release_date)?Number(td.release_date.slice(0,4)):null;
 const runtime=td?.runtime&&Number.isInteger(td.runtime)&&td.runtime>0?td.runtime:null;
 const rows:{label:string;values:Value[]}[]=[
 {label:"Title",values:[m.title,wd?.title??null,td?.title??null]},
 {label:"Release year",values:[m.release_year,wd?.year??null,year]},
 {label:"Running time (minutes)",values:[m.runtime_minutes,wd?.runtime??null,runtime]},
 {label:"Genre labels",values:[[m.genre_1,m.genre_2].filter(Boolean).sort().join("; ")||null,wd?.genres.slice().sort().join("; ")||null,td?.genres?.map(g=>g.name).sort().join("; ")||null]},
 {label:"Production studio",values:[m.production_studio,wd?.studio??null,td?productionStudio(td):null]}
 ];
 return <main className="section"><div className="container"><Link href={"/admin/movies/"+id} className="back-link">← Edit movie</Link><h1 className="omh-page-title">Compare historical sources: {m.title} ({m.release_year??"?"})</h1><p>Read-only comparison of linked source records. Agreement is not verification: sources may share errors or describe different editions. Differences in runtimes, release territories, genre vocabularies and studio credits require research.</p>
 <section className="account-card"><h2>Source availability</h2><p>Wikidata: {!wikilink?"Not linked":w.status==="rejected"?"Lookup failed":"Retrieved"} {wikilink&&<a href={"https://www.wikidata.org/wiki/"+m.wikidata_id} target="_blank" rel="noopener noreferrer">Review linked source ↗</a>}</p><p>TMDB: {!ready?"Provider setup required":!tmdbLinked?"Not linked":t.status==="rejected"?"Lookup failed":"Retrieved"} {tmdbLinked&&<a href={"https://www.themoviedb.org/movie/"+m.tmdb_id} target="_blank" rel="noopener noreferrer">Review linked source ↗</a>}</p><p><Link href={"/admin/wikidata?q="+encodeURIComponent(m.title)}>Find Wikidata record</Link> · <Link href={"/admin/metadata?q="+encodeURIComponent(m.title)}>Find TMDB record</Link></p></section>
 <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr>{["Field","Our catalog","Wikidata","TMDB","Comparison"].map(h=><th key={h} scope="col" style={{textAlign:"left",padding:12}}>{h}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.label} style={{borderTop:"1px solid var(--border)"}}><th scope="row" style={{padding:12,textAlign:"left"}}>{r.label}</th>{r.values.map((v,i)=><td key={i} style={{padding:12,overflowWrap:"anywhere"}}>{v??"Unavailable"}</td>)}<td style={{padding:12}}>{assess(r.values)}</td></tr>)}</tbody></table></div>
 <p className="detail-muted">Wikidata uses the earliest eligible release year and excludes conflicting runtime values; TMDB uses its selected release date. Genre lists are compared as labels, not equivalent taxonomies. No MPA rating is inferred from these providers.</p><div className="omh-admin-actions"><Link href={"/admin/history?kind=movie&id="+id}>Record field evidence or dispute →</Link><Link href={"/admin/movies/"+id}>Edit catalog values separately →</Link></div></div></main>;
}
