import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient,getRenderUser} from "../lib/supabase/server";
import {loadLibrary,loadOwnRatings,type LibraryMovie} from "../lib/library";
import CatalogImage from "../components/catalog-image";

export const metadata={title:"Movie Discovery | Our Movie House",robots:{index:false,follow:false}};
type Pick={film:LibraryMovie;reason:string};
const genres=(m:LibraryMovie)=>[...new Set([m.genre_1,m.genre_2].filter((g):g is string=>typeof g==="string"&&g.trim().length>0))];
const decade=(m:LibraryMovie)=>typeof m.release_year==="number"?Math.floor(m.release_year/10)*10:null;
const compare=(a:LibraryMovie,b:LibraryMovie)=>a.title.localeCompare(b.title)||a.id.localeCompare(b.id);
function Shelf({title,description,picks,empty}:{title:string;description:string;picks:Pick[];empty:string}){
 return <section className="omh-dashboard-section"><h2>{title}</h2><p className="omh-section-note">{description}</p>{picks.length?<div className="omh-film-shelf">{picks.map(({film:m,reason})=><Link className="omh-shelf-card" key={m.id} href={"/movies/"+m.id}><div className="movie-poster">{m.poster_url?<CatalogImage thumbnailWidth={500} src={m.poster_url} alt={m.title+" poster"} loading="lazy" decoding="async"/>:<div className="poster-placeholder"><strong>{m.title}</strong></div>}</div><h3>{m.title}</h3><p>{m.release_year??"Year unknown"}</p><p className="detail-muted">{reason}</p></Link>)}</div>:<p className="omh-personal-empty">{empty}</p>}</section>;
}
export default async function Discovery({searchParams}:{searchParams:Promise<{decade?:string}>}){
 const {data:{user}}=await getRenderUser();
 if(!user)redirect("/login?next=%2Fdiscover#auth-signin");
 const s=await createClient(),q=await searchParams;
 async function ids(table:"watchlist_items"|"omh_diary_entries"){
  const result=new Set<string>();
  for(let offset=0;;offset+=500){
   const {data,error}=await s.from(table).select("movie_id").eq("user_id",user!.id).order("id").range(offset,offset+499);
   if(error)throw error;
   for(const r of data??[])if(r.movie_id)result.add(r.movie_id);
   if((data??[]).length<500)return result;
  }
 }
 const [library,own,watched,saved]=await Promise.all([loadLibrary().catch(()=>null),loadOwnRatings().catch(()=>null),ids("omh_diary_entries").catch(()=>null),ids("watchlist_items").catch(()=>null)]);
 if(!library||!own||!watched)return <main className="section omh-member-dashboard"><div className="container"><Link href="/">← Home</Link><h1 className="omh-page-title">Movie Discovery</h1><p role="alert">Your catalog, ratings or viewing history could not be loaded. Please refresh to try again.</p><Link href="/movies">Browse Movie Catalog →</Link></div></main>;
 const ratings=own.ratings;
 const rated=library.filter(m=>ratings[m.id]!=null).sort((a,b)=>ratings[b.id]-ratings[a.id]||compare(a,b));
 const unseen=library.filter(m=>ratings[m.id]==null&&!watched.has(m.id));
 const stats=new Map<string,{sum:number;count:number}>();
 for(const m of rated)for(const g of genres(m)){const v=stats.get(g)??{sum:0,count:0};v.sum+=ratings[m.id];v.count++;stats.set(g,v);}
 const favoriteGenres=[...stats].filter(([,v])=>v.sum/v.count>=7).sort((a,b)=>b[1].sum/b[1].count-a[1].sum/a[1].count||b[1].count-a[1].count);
 const preferred=new Set(favoriteGenres.map(([g])=>g));
 const matches=(m:LibraryMovie)=>genres(m).filter(g=>preferred.has(g));
 const affinity=(m:LibraryMovie)=>{const gs=matches(m);return gs.length?gs.reduce((sum,g)=>{const v=stats.get(g)!;return sum+v.sum/v.count;},0)/gs.length:0;};
 const recommended=unseen.filter(m=>matches(m).length).sort((a,b)=>affinity(b)-affinity(a)||(b.communityScore??0)-(a.communityScore??0)||compare(a,b)).slice(0,6).map(film=>({film,reason:"Matches your highly rated "+matches(film).join(" / ")+" films"}));
 const gems=unseen.filter(m=>m.communityCount>=3&&m.communityScore!==null&&m.communityScore>=8).sort((a,b)=>b.communityScore!-a.communityScore!||a.communityCount-b.communityCount||compare(a,b)).slice(0,6).map(film=>({film,reason:film.communityScore!.toFixed(2)+" / 10 · "+film.communityCount+" community ratings"}));
 const anchor=rated.find(m=>ratings[m.id]>=8&&genres(m).some(g=>unseen.some(n=>genres(n).includes(g))));
 const related=anchor?unseen.filter(m=>genres(m).some(g=>genres(anchor).includes(g))).sort((a,b)=>genres(b).filter(g=>genres(anchor).includes(g)).length-genres(a).filter(g=>genres(anchor).includes(g)).length||Number(decade(b)===decade(anchor))-Number(decade(a)===decade(anchor))||compare(a,b)).slice(0,6).map(film=>({film,reason:"Shared genre: "+genres(film).filter(g=>genres(anchor).includes(g)).join(" / ")})):[];
 const decades=[...new Set(library.map(decade).filter((d):d is number=>d!==null))].sort((a,b)=>a-b);
 const chosen=decades.includes(Number(q.decade))?Number(q.decade):decades.find(d=>unseen.some(m=>decade(m)===d))??decades[0];
 const decadeFilms=unseen.filter(m=>decade(m)===chosen).sort(compare).slice(0,12).map(film=>({film,reason:genres(film).join(" / ")||"Explore this era"}));
 const watchlist=unseen.filter(m=>saved?.has(m.id)).sort(compare);
 const candidates=watchlist.length?watchlist:recommended.length?recommended.map(p=>p.film):unseen.slice().sort(compare);
 const pick=candidates.length?candidates[Math.floor(Date.now()/86400000)%candidates.length]:null;
 return <main className="section omh-member-dashboard"><div className="container">
 <Link href="/">← Home</Link><div className="eyebrow">Discover your next favorite film</div><h1 className="omh-page-title">Movie Discovery</h1><p className="account-intro">Explore the catalog through your own tastes. These suggestions exclude titles you have rated or logged in your movie diary; an unlogged viewing may still appear.</p>
 <nav className="omh-link-grid" aria-label="Movie tools"><Link href="/movies">Movie Catalog →</Link><Link href="/watchlist">Watchlist →</Link><Link href="/people">People of Cinema →</Link><Link href="/timeline">Cinema Timeline →</Link></nav>
 {saved===null&&<p role="status">Watchlist unavailable; the daily pick uses other eligible titles.</p>}
 <Shelf title="Tonight’s Movie Pick" description="A daily suggestion, prioritizing unlogged films on your watchlist." picks={pick?[{film:pick,reason:watchlist.length?"From your watchlist":recommended.length?"Matches your tastes":"Explore a new-to-your-log film"}]:[]} empty="You have rated or logged every available title."/>
 <Shelf title="Recommended for You" description="Unrated, unlogged films matching genres you have rated 7 or above on average." picks={recommended} empty="Rate more films to build recommendations, or explore a decade below."/>
 <Shelf title="Hidden Gems" description="Films with community averages of at least 8.00 from three or more members, not yet in your ratings or viewing log." picks={gems} empty="No qualifying community-rated films yet. Check back as more members rate movies."/>
 <Shelf title={anchor?"Because You Enjoyed "+anchor.title:"Because You Enjoyed…"} description="Genre and era connections to a film you rated at least 8.00." picks={related} empty="Rate a favorite film to discover similar titles."/>
 <section className="omh-dashboard-section"><h2>Explore a Decade</h2><form action="/discover#decade-results" method="get" className="account-form"><label htmlFor="discover-decade">Select an era</label><select name="decade" id="discover-decade" defaultValue={chosen}>{decades.map(d=><option key={d} value={d}>{d}s</option>)}</select><button type="submit" className="button-secondary">Explore decade</button></form><div id="decade-results"><Shelf title={chosen?chosen+"s discoveries":"Decade discoveries"} description="Up to twelve titles from this era that are not rated or logged by you." picks={decadeFilms} empty="No remaining unrated, unlogged movies for this decade."/></div></section>
 <p className="detail-muted">Your suggestions use your own saved ratings, viewing history and watchlist, plus qualifying community averages. They are not shared with other members.</p>
 </div></main>;
}
