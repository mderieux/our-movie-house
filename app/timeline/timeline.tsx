"use client";
import CatalogImage from "../components/catalog-image";
import Link from "next/link";
import {useMemo,useState} from "react";
type Film={id:string;title:string;release_year:number|null;poster_url:string|null;genre_1:string|null;genre_2:string|null;communityScore:number|null};
const ranges=[["all","All ratings"],["rated","Rated"],["unrated","Not rated"],...Array.from({length:9},(_,i)=>[String(9-i),9-i===9?"9–10":(9-i)+"–<"+(10-i)])];
export default function Timeline({movies,ratings,signedIn}:{movies:Film[];ratings:Record<string,number>;signedIn:boolean}){
 const [decade,setDecade]=useState("all"),[genre,setGenre]=useState("all"),[query,setQuery]=useState(""),[source,setSource]=useState(signedIn?"personal":"community"),[range,setRange]=useState("all");
 const genres=useMemo(()=>[...new Set(movies.flatMap(m=>[m.genre_1,m.genre_2]).filter((g):g is string=>Boolean(g)))].sort(),[movies]);
 const decades=useMemo(()=>[...new Set(movies.flatMap(m=>m.release_year==null?[]:[Math.floor(m.release_year/10)*10]))].sort((a,b)=>a-b),[movies]);
 const score=(m:Film)=>source==="personal"?ratings[m.id]??null:m.communityScore;
 const filtered=movies.filter(m=>{
  const d=m.release_year==null?"unknown":String(Math.floor(m.release_year/10)*10);
  if(decade!=="all"&&d!==decade)return false;
  if(genre!=="all"&&m.genre_1!==genre&&m.genre_2!==genre)return false;
  if(query.trim()&&!m.title.toLowerCase().includes(query.trim().toLowerCase()))return false;
  const value=score(m);if(range==="all")return true;if(range==="rated")return value!==null;if(range==="unrated")return value===null;
  const min=Number(range);return value!==null&&value>=min&&(min===9?value<=10:value<min+1);
 }).sort((a,b)=>(a.release_year??Infinity)-(b.release_year??Infinity)||a.title.localeCompare(b.title)||a.id.localeCompare(b.id));
 const groups=[...decades.map(d=>({key:String(d),label:d+"s",films:filtered.filter(m=>m.release_year!=null&&Math.floor(m.release_year/10)*10===d)})),{key:"unknown",label:"Year unknown",films:filtered.filter(m=>m.release_year==null)}].filter(g=>g.films.length);
 return <>
 <section className="omh-timeline-filters" aria-label="Timeline filters">
 <label>Search films<input type="search" enterKeyHint="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Movie title"/></label>
 <label>Decade<select value={decade} onChange={e=>setDecade(e.target.value)}><option value="all">All decades</option>{decades.map(d=><option key={d} value={d}>{d}s</option>)}{movies.some(m=>m.release_year==null)&&<option value="unknown">Year unknown</option>}</select></label>
 <label>Genre<select value={genre} onChange={e=>setGenre(e.target.value)}><option value="all">All genres</option>{genres.map(g=><option key={g}>{g}</option>)}</select></label>
 <label>Rating source<select value={source} onChange={e=>{setSource(e.target.value);setRange("all");}}>{signedIn&&<option value="personal">My ratings</option>}<option value="community">Community ratings</option></select></label>
 <label>Rating range<select value={range} onChange={e=>setRange(e.target.value)}>{ranges.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
 <button type="button" className="button-secondary" onClick={()=>{setDecade("all");setGenre("all");setQuery("");setRange("all");setSource(signedIn?"personal":"community");}}>Reset filters</button></section>
 <p className="collection-count" role="status">{filtered.length} of {movies.length} films · {source==="personal"?"My ratings":"Community ratings"}</p>
 {groups.length>0?<><nav className="omh-timeline-jumps" aria-label="Jump to decade">{groups.map(g=><a key={g.key} href={"#decade-"+g.key}>{g.label}</a>)}</nav><p className="detail-muted">Scroll each decade horizontally to explore its films. Select a poster to open the movie page.</p>
 {groups.map(g=><section className="omh-timeline-decade" id={"decade-"+g.key} key={g.key}><div className="omh-section-heading"><h2>{g.label}</h2><span>{g.films.length} films</span></div><div className="omh-timeline-track" role="region" aria-label={g.label+" film timeline"} tabIndex={0}>{g.films.map(m=><Link key={m.id} className="omh-timeline-film" href={"/movies/"+m.id+"?from=timeline"} title={m.title+(m.release_year?" ("+m.release_year+")":"")}><div className="movie-poster">{m.poster_url?<CatalogImage src={m.poster_url} alt="" loading="lazy"/>:<div className="poster-placeholder">{m.title}</div>}<span className="omh-timeline-hover">View film →</span></div><div className="omh-timeline-tick" aria-hidden="true"/><span className="omh-timeline-year">{m.release_year??"Unknown"}</span><h3>{m.title}</h3><span className="omh-score">{score(m)===null?"Not rated":"★ "+score(m)!.toFixed(source==="personal"?3:2)}</span></Link>)}</div></section>)}</>:<p>No movies match these filters.</p>}
 </>;
}
