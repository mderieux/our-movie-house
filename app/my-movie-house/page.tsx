import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "../lib/supabase/server";
import {loadLibrary,loadOwnRatings} from "../lib/library";
import RankedFilms from "../components/ranked-films";
export default async function MyMovieHouse(){
  const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");
  let movies:Awaited<ReturnType<typeof loadLibrary>>=[];let ratings:Record<string,number>={};let failed=false;
  try{const [library,own]=await Promise.all([loadLibrary(),loadOwnRatings()]);movies=library;ratings=own.ratings;}catch{failed=true;}
  const {count:watchlistCount,error:watchlistError}=await s.from("watchlist_items").select("id",{count:"exact",head:true}).eq("user_id",user.id);
  const scores=Object.values(ratings), average=scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null;
  const rated=movies.filter(m=>ratings[m.id]!=null).sort((a,b)=>ratings[b.id]-ratings[a.id]||a.title.localeCompare(b.title));
  const genres=new Map<string,{sum:number,count:number}>();
  for(const m of rated)for(const g of new Set([m.genre_1,m.genre_2]))if(g){const old=genres.get(g)??{sum:0,count:0};genres.set(g,{sum:old.sum+ratings[m.id],count:old.count+1});}
  const preferences=[...genres].sort((a,b)=>b[1].sum/b[1].count-a[1].sum/a[1].count||b[1].count-a[1].count);
  const affinities=(m:typeof movies[number])=>{const matches=[...new Set([m.genre_1,m.genre_2])].flatMap(g=>g&&genres.has(g)?[genres.get(g)!]:[]);return matches.length?matches.reduce((sum,g)=>sum+g.sum/g.count,0)/matches.length:null;};
  const suggested=movies.filter(m=>ratings[m.id]==null&&affinities(m)!==null).sort((a,b)=>affinities(b)!-affinities(a)!||(b.communityScore??0)-(a.communityScore??0)||a.title.localeCompare(b.title)).slice(0,6);
  return <main className="section"><div className="container"><div className="eyebrow">Your personal cinema space</div><h1 className="omh-page-title">My Movie House</h1><p className="account-intro">Your ratings, watchlist, and discoveries — separate from account settings.</p>{failed&&<p role="alert" className="account-alert account-error">Some movie data could not be loaded.</p>}
  <div className="omh-stat-grid">{[["Movies rated",failed?"—":String(scores.length)],["Average rating",failed||average===null?"—":average.toFixed(3)],["Watchlist",watchlistError?"—":String(watchlistCount??0)],["Favorite genre",failed?"—":preferences[0]?.[0]??"—"]].map(([label,value])=><div className="omh-stat" key={label}><span className="detail-label">{label}</span><strong>{value}</strong></div>)}</div>
  <div className="omh-link-grid">{[["My ratings & statistics","/profile"],["Watchlist","/watchlist"],["Movie diary","/my-movie-house/library#diary"],["Movie ownership","/my-movie-house/library#ownership"],["Custom lists","/my-movie-house/library#lists"],["Friends","/friends"],["Family groups","/families"],["Movie nights","/events"],["Account settings","/profile#privacy"]].map(([label,href])=><Link key={label} href={href}>{label} →</Link>)}</div>
  <section className="omh-dashboard-section"><h2>My highest-rated movies</h2><div className="omh-film-shelf">{rated.slice(0,6).map(m=><Link key={m.id} className="omh-shelf-card" href={"/movies/"+m.id}><div className="movie-poster">{m.poster_url?<img src={m.poster_url} alt={m.title+" poster"}/>:<div className="poster-placeholder"><strong>{m.title}</strong></div>}</div><h3>{m.title}</h3><p className="omh-score">★ {ratings[m.id].toFixed(3)}</p></Link>)}</div>{!rated.length&&!failed&&<p>Rate films to build your personal rankings.</p>}</section>
  <section className="omh-dashboard-section"><h2>Recommended for me</h2><p className="omh-section-note">Unrated films in genres you have rated highly. Recommendations use only your own ratings.</p><RankedFilms films={suggested}/>{!suggested.length&&<Link className="button-secondary" href="/#movies">Explore the collection</Link>}</section>
  <section className="omh-dashboard-section"><h2>Genre statistics</h2>{preferences.length?<div className="omh-stat-grid">{preferences.map(([g,v])=><div className="omh-stat" key={g}><span className="detail-label">{g}</span><strong>{(v.sum/v.count).toFixed(3)}</strong><small>{v.count} rated</small></div>)}</div>:<p>Rate more films to see your genre averages.</p>}</section>
  </div></main>;
}
