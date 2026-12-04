import Link from "next/link";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import {featureVisible} from "../lib/feature-preferences";
import {redirect} from "next/navigation";
import {createClient,getRenderUser} from "../lib/supabase/server";
import {loadLibrary,loadOwnRatings} from "../lib/library";
import RankedFilms from "../components/ranked-films";
import CatalogImage from "../components/catalog-image";
export default async function MyMovieHouse(){
  const s=await createClient();const {data:{user}}=await getRenderUser();if(!user)redirect("/login");
  const [hidden, {count:watchlistCount,error:watchlistError}, {data:diaryRows,error:diaryError}, {data:ownershipStats,error:ownedError}, libraryAndRatings]=await Promise.all([
    getHiddenFeatures(user),
    s.from("watchlist_items").select("id",{count:"exact",head:true}).eq("user_id",user.id),
    s.from("omh_diary_entries").select("movie_id").eq("user_id",user.id).limit(1000),
    s.rpc("omh_collection_stats").maybeSingle(),
    Promise.all([loadLibrary(),loadOwnRatings()]).catch(()=>null),
  ]);
  let movies:Awaited<ReturnType<typeof loadLibrary>>=[];let ratings:Record<string,number>={};let failed=false;let again:Record<string,boolean>={};
  if(libraryAndRatings){const [library,own]=libraryAndRatings;movies=library;ratings=own.ratings;again=own.again;}else{failed=true;}
  const scores=Object.values(ratings), average=scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null;
  const rated=movies.filter(m=>ratings[m.id]!=null).sort((a,b)=>ratings[b.id]-ratings[a.id]||a.title.localeCompare(b.title));
  const genres=new Map<string,{sum:number,count:number}>();
  for(const m of rated)for(const g of new Set([m.genre_1,m.genre_2]))if(g){const old=genres.get(g)??{sum:0,count:0};genres.set(g,{sum:old.sum+ratings[m.id],count:old.count+1});}
  const preferences=[...genres].sort((a,b)=>b[1].sum/b[1].count-a[1].sum/a[1].count||b[1].count-a[1].count);
  const affinities=(m:typeof movies[number])=>{const matches=[...new Set([m.genre_1,m.genre_2])].flatMap(g=>g&&genres.has(g)?[genres.get(g)!]:[]);return matches.length?matches.reduce((sum,g)=>sum+g.sum/g.count,0)/matches.length:null;};
  const suggested=movies.filter(m=>ratings[m.id]==null&&affinities(m)!==null).sort((a,b)=>affinities(b)!-affinities(a)!||(b.communityScore??0)-(a.communityScore??0)||a.title.localeCompare(b.title)).slice(0,6);
  const decades=new Map<number,{count:number;sum:number}>();
  for(const m of rated)if(m.release_year!==null){const decade=Math.floor(m.release_year/10)*10;const v=decades.get(decade)??{count:0,sum:0};decades.set(decade,{count:v.count+1,sum:v.sum+ratings[m.id]});}
  const decadeStats=[...decades].sort((a,b)=>a[0]-b[0]);
  const rewatchCount=rated.filter(m=>again[m.id]).length;
  const distribution=Array.from({length:10},(_,i)=>({min:i+1,count:scores.filter(score=>score>=i+1&&(i===9?score<=10:score<i+2)).length})).filter(r=>r.count>0);
  const runtimeById=new Map(movies.map(m=>[m.id,m.runtime_minutes]));
  const knownViewings=(diaryRows??[]).filter(r=>{const n=runtimeById.get(r.movie_id);return typeof n==="number"&&n>0;});
  const totalMinutes=knownViewings.reduce((sum,r)=>sum+(runtimeById.get(r.movie_id)??0),0);
  return <main className="section omh-member-dashboard"><div className="container"><div className="eyebrow">Your personal cinema space</div><h1 className="omh-page-title">My Movie House</h1><p className="account-intro">Your personal cinema dashboard: saved ratings, owned films, viewing history, and discoveries.</p>{failed&&<p role="alert" className="account-alert account-error">Some movie data could not be loaded.</p>}
  <nav className="omh-mobile-community-jumps" aria-label="Personal dashboard sections"><a href="#dashboard-tools">My tools</a><a href="#dashboard-ratings">Top ratings</a>{!hidden.includes("recommendations")&&<a href="#dashboard-recommendations">Recommendations</a>}{!hidden.includes("statistics")&&<a href="#dashboard-statistics">Statistics</a>}</nav>
  <section id="dashboard-tools" className="omh-dashboard-section"><h2>My everyday tools</h2><div className="omh-link-grid omh-member-dashboard-links">{[["Movie Catalog","/movies"],["My Movie Rankings","/my-movie-house/rankings"],["My Ratings","/profile#profile-ratings"],["My Movie Library","/my-movie-house/collection"],["Watchlist","/watchlist"],["Do I Own It?","/my-movie-house/collection?mode=check"],["Friends","/friends"],["Family groups","/families"],["Movie diary","/my-movie-house/library#diary"],["Custom lists","/my-movie-house/library#lists"]].filter(([,href])=>featureVisible(href,hidden)).map(([label,href])=><Link key={label} href={href}>{label} →</Link>)}</div></section>
  <div className="omh-stat-grid">{[["Movies rated",failed?"—":String(scores.length)],["Average rating",failed||average===null?"—":average.toFixed(3)],["Watchlist",watchlistError?"—":String(watchlistCount??0)],["Highest-rated genre",failed?"—":preferences[0]?.[0]??"—"],["Movies owned",ownedError?"—":String((ownershipStats as {films?:number}|null)?.films??0)],["Logged viewings",diaryError?"—":String(diaryRows?.length??0)+(diaryRows?.length===1000?"+":"")]].map(([label,value])=><div className="omh-stat" key={label}><span className="detail-label">{label}</span><strong>{value}</strong></div>)}</div>
  <section id="dashboard-ratings" className="omh-dashboard-section"><div className="omh-section-heading"><h2>My highest-rated movies</h2><Link className="button-secondary" href="/my-movie-house/rankings">All my movie rankings →</Link></div><div className="omh-film-shelf">{rated.slice(0,6).map(m=><Link key={m.id} className="omh-shelf-card" href={"/movies/"+m.id}><div className="movie-poster">{m.poster_url?<CatalogImage thumbnailWidth={500} src={m.poster_url} alt={m.title+" poster"} loading="lazy" decoding="async"/>:<div className="poster-placeholder"><strong>{m.title}</strong></div>}</div><h3>{m.title}</h3><p className="omh-score">★ {ratings[m.id].toFixed(3)}</p></Link>)}</div>{!rated.length&&!failed&&<p className="omh-personal-empty">Rate films to build your personal rankings.</p>}</section>
  {!hidden.includes("recommendations")&&<section id="dashboard-recommendations" className="omh-dashboard-section"><h2>Recommended for me</h2><p className="omh-section-note">Unrated films in genres you have rated highly. Recommendations use your own genre ratings, with the public community score as a tie-breaker.</p><RankedFilms films={suggested}/>{suggested.length>0&&<details><summary>Why these films?</summary>{suggested.map(m=><p key={m.id}><Link href={"/movies/"+m.id}>{m.title}</Link> — matches {[...new Set([m.genre_1,m.genre_2])].filter(g=>g&&genres.has(g)).join(", ")}.</p>)}</details>}{!suggested.length&&<Link className="button-secondary" href="/movies">Explore the Movie Catalog</Link>}</section>}
  {!hidden.includes("statistics")&&<><section id="dashboard-statistics" className="omh-dashboard-section"><h2>Genre statistics</h2>{preferences.length?<div className="omh-stat-grid">{preferences.map(([g,v])=><div className="omh-stat" key={g}><span className="detail-label">{g}</span><strong>{(v.sum/v.count).toFixed(3)}</strong><small>{v.count} rated</small></div>)}</div>:<p className="omh-personal-empty">Rate more films to see your genre averages.</p>}</section>
  <section className="omh-dashboard-section"><h2>My cinema statistics</h2><div className="omh-stat-grid"><div className="omh-stat"><span className="detail-label">Would watch again</span><strong>{failed?"—":rewatchCount}</strong><small>Rated films marked for rewatching</small></div><div className="omh-stat"><span className="detail-label">Estimated cinema hours</span><strong>{failed||diaryError?"—":(totalMinutes/60).toFixed(1)}</strong><small>Known catalog runtimes for {knownViewings.length} logged viewings{diaryRows?.length===1000?" (first 1,000 entries)":""}</small></div></div>
  <h3>Ratings by decade</h3>{decadeStats.length?<div className="omh-stat-grid">{decadeStats.map(([d,v])=><div className="omh-stat" key={d}><span className="detail-label">{d}s</span><strong>{(v.sum/v.count).toFixed(3)}</strong><small>{v.count} rated</small></div>)}</div>:<p className="omh-personal-empty">No decade statistics yet.</p>}
  <h3>Rating distribution</h3>{distribution.length?<div className="omh-distribution">{distribution.map(r=><div key={r.min}><span>{r.min===10?"10":r.min+"–<"+(r.min+1)}</span><meter min={0} max={scores.length} value={r.count} aria-label={r.count+" movies"}/><span>{r.count}</span></div>)}</div>:<p className="omh-personal-empty">Rate movies to see your rating distribution.</p>}
  <p className="omh-section-note">Viewing time is estimated from film runtimes, not tracked playback. Entries without a known runtime are excluded.</p></section></>}
  <details className="account-card omh-secondary-section"><summary>Explore more</summary><div className="omh-link-grid">{[["Pick my movie","/random"],["Compare movies","/compare"],["Movie nights","/events"],["Movie clubs","/clubs"],["People I follow","/my-movie-house/following"],["My achievements","/my-movie-house/achievements"],["Viewing challenges","/my-movie-house/challenges"],["Annual cinema recap","/my-movie-house/recap"],["Private movie titles","/my-movie-house/personal-titles"]].filter(([,href])=>featureVisible(href,hidden)).map(([label,href])=><Link key={label} href={href}>{label} →</Link>)}</div></details>
  <details className="account-card omh-secondary-section"><summary>Account &amp; help</summary><div className="omh-link-grid"><Link href="/profile#privacy">Account settings →</Link><Link href="/profile/features">Customize features →</Link><Link href="/guide">Feature guide →</Link></div></details>
  </div></main>;
}
