import Link from "next/link";
import {createClient} from "../lib/supabase/server";
import {loadLibrary,loadOwnRatings,topCommunity,type LibraryMovie} from "../lib/library";
import {featureVisible,type HiddenFeatures} from "../lib/feature-preferences";
import RankedFilms from "./ranked-films";
import CatalogImage from "./catalog-image";
import ConnectionActivity from "./connection-activity";
import {normalizeWelcome,welcomeSteps} from "../lib/welcome";
import {saveWelcome} from "../start/actions";

const shortcuts=[
 ["Movie Catalog","Discover films, compare ratings and rate movies","/movies","▣"],
 ["Movie Discovery","Find films that suit your tastes","/discover","★"],
 ["My Movie Rankings","See your complete numbered movie gallery","/my-movie-house/rankings","★"],
 ["My Ratings","Review your saved scores","/profile#profile-ratings","★"],
 ["Watchlist","Choose your next film","/watchlist","♡"],
 ["My Movie Library","Manage the movies you own","/my-movie-house/collection","▤"],
 ["Friends & Family","Connect and share movies together","/community","◎"],
 ["My Friends","Find and connect with your friends","/friends","◎"],
 ["Family Groups","Share movies with your family","/families","◎"],
 ["Do I Own It?","Check your collection before buying","/my-movie-house/collection?mode=check","✓"],
] as const;
export default async function MemberHome({userId,hidden,welcome}:{userId:string;hidden:HiddenFeatures;welcome:ReturnType<typeof normalizeWelcome>}){
 const s=await createClient();
 const communityVisible=!hidden.includes("community");
 const monthlyVisible=featureVisible("/movie-of-the-month",hidden);
 const activityVisible=communityVisible&&!hidden.includes("activity_feed");
 const overviewVisible=!hidden.includes("home_overview");
 const watchlistVisible=!hidden.includes("home_watchlist");
 const recommendationsVisible=!hidden.includes("recommendations");
 const rankingsVisible=!hidden.includes("discover");
 const recentVisible=!hidden.includes("home_recent");
 const needsLibrary=watchlistVisible||recommendationsVisible||rankingsVisible||recentVisible;
 const needsRatings=overviewVisible||recommendationsVisible||!welcome.dismissed;
 const [profile,watchlist,owned,libraryResult,ownResult,unread,requests,ballot]=await Promise.all([
  s.from("profiles").select("display_name").eq("id",userId).maybeSingle(),
  watchlistVisible?s.from("watchlist_items").select("id,movie_id",{count:"exact"}).eq("user_id",userId).order("created_at",{ascending:false}).limit(6):overviewVisible?s.from("watchlist_items").select("id,movie_id",{count:"exact",head:true}).eq("user_id",userId):Promise.resolve({data:null,count:null,error:null}),
  overviewVisible?s.rpc("omh_collection_stats").maybeSingle():Promise.resolve({data:null,error:null}),
  needsLibrary?loadLibrary(rankingsVisible).catch(()=>null):Promise.resolve(null),
  needsRatings?loadOwnRatings().catch(()=>null):Promise.resolve(null),
  overviewVisible?s.from("member_notifications").select("id",{count:"exact",head:true}).eq("user_id",userId).is("read_at",null).is("archived_at",null):Promise.resolve({count:null,error:null}),
  communityVisible?s.from("friend_requests").select("id",{count:"exact",head:true}).eq("to_user_id",userId).eq("status","pending"):Promise.resolve({count:0,error:null}),
  monthlyVisible?s.from("omh_monthly_ballots").select("id,month,phase").order("month",{ascending:false}).limit(1).maybeSingle():Promise.resolve({data:null,error:null}),
 ]);
 const films:LibraryMovie[]=libraryResult??[];
 const ratings:Record<string,number>=ownResult?.ratings??{};
 const movieById=new Map<string,LibraryMovie>(films.map(m=>[m.id,m] as const));
 const saved:LibraryMovie[]=[];
 for(const row of (watchlist.data??[]) as {movie_id:string}[]){const film=movieById.get(row.movie_id);if(film)saved.push(film);}
 const genres=new Map<string,{sum:number,count:number}>();
 for(const m of films){const score=ratings[m.id];if(score==null)continue;for(const g of new Set([m.genre_1,m.genre_2]))if(g){const v=genres.get(g)??{sum:0,count:0};genres.set(g,{sum:v.sum+score,count:v.count+1});}}
 const affinity=(m:LibraryMovie)=>{const matches=[...new Set([m.genre_1,m.genre_2])].flatMap(g=>g&&genres.has(g)?[genres.get(g)!]:[]);return matches.length?matches.reduce((sum,g)=>sum+g.sum/g.count,0)/matches.length:-1};
 const suggested=films.filter(m=>ratings[m.id]==null&&affinity(m)>=0).sort((a,b)=>affinity(b)-affinity(a)||a.title.localeCompare(b.title)).slice(0,6);
 const recent=[...films].filter(m=>m.created_at&&Number.isFinite(Date.parse(m.created_at))).sort((a,b)=>Date.parse(b.created_at!)-Date.parse(a.created_at!)||a.title.localeCompare(b.title)).slice(0,6);
 const ratedCount=ownResult?Object.keys(ratings).length:null;
 const stats=[["Movies rated",ratedCount,"/profile#profile-ratings"],["Watchlist",watchlist.error?null:watchlist.count,"/watchlist"],["Movies owned",owned.error?null:Number((owned.data as {films?:number}|null)?.films??0),"/my-movie-house/collection"],["Unread notifications",unread.error?null:unread.count,"/notifications"]] as const;
 return <main className="omh-home-page omh-member-home" data-home-audience="member">
  <section className="omh-member-home-banner"><div className="container"><div className="eyebrow">Discover, appreciate and share cinema</div><h1>Welcome back{profile.data?.display_name?.trim()?", "+profile.data.display_name.trim().split(/\s+/)[0]:""}</h1><p>Discover your next favorite film, celebrate your own movie journey and enjoy cinema together.</p><div className="omh-hero-actions"><Link href="/movies#movie-search" className="button-primary">Browse Movie Catalog</Link><Link href="/my-movie-house" className="omh-outline-button">My Movie House</Link></div></div></section>
  <div className="container omh-home-content">
   <section><h2>Your everyday movie tools</h2><div className="omh-home-card-grid">{shortcuts.filter(([, ,href])=>featureVisible(href,hidden)).map(([title,desc,href,icon])=><Link className="omh-home-action" href={href} key={href}><span aria-hidden="true">{icon}</span><div><strong>{title}</strong><small>{desc}</small></div></Link>)}</div></section>
   {!hidden.includes("home_overview")&&<section aria-label="Your movie activity"><div className="omh-stat-grid">{stats.map(([label,value,href])=><Link className="omh-stat" href={href} key={label}><span className="detail-label">{label}</span><strong>{value??"—"}</strong></Link>)}</div></section>}
   {!hidden.includes("home_watchlist")&&<section className="omh-dashboard-section"><div className="omh-section-heading"><h2>From your watchlist</h2><Link className="button-secondary" href="/watchlist">View watchlist →</Link></div>{watchlist.error||!libraryResult?<p className="omh-home-empty" role="status">Watchlist preview temporarily unavailable.</p>:saved.length?<div className="omh-film-shelf">{saved.map(m=><Link className="omh-shelf-card" key={m.id} href={"/movies/"+m.id}><div className="movie-poster">{m.poster_url?<CatalogImage thumbnailWidth={500} src={m.poster_url} alt={m.title+" poster"}/>:<div className="poster-placeholder"><strong>{m.title}</strong></div>}</div><h3>{m.title}</h3><p>{m.release_year}</p></Link>)}</div>:<p className="omh-home-empty">Save a movie to your watchlist to plan your next viewing.</p>}</section>}
   {featureVisible("/discover",hidden)&&<section className="omh-dashboard-section"><div className="omh-section-heading"><h2>Discover your next favorite</h2><Link href="/discover" className="button-secondary">Movie Discovery →</Link></div><div className="omh-home-card-grid">{[["Tonight’s Movie Pick","Choose what to watch tonight","/discover#tonights-pick"],["Hidden Gems","Discover highly rated films","/discover#hidden-gems"],["Explore a Decade","Discover cinema by era","/discover#decade-results"],...(!hidden.includes("community")?[["Family Favorites","Discover films your family enjoys","/discover#family-favorites"]]:[]),...(featureVisible("/people",hidden)?[["Actors & Actresses","Find more films featuring your favorites","/discover#favorite-performers"],["Discover a Director","Explore the work of directors you enjoy","/discover#favorite-directors"]]:[])].map(([title,description,href])=><Link key={href} className="omh-home-action" href={href}><div><strong>{title}</strong><small>{description}</small></div></Link>)}</div></section>}
   {!hidden.includes("recommendations")&&<section className="omh-dashboard-section"><div className="omh-section-heading"><h2>Recommended for you</h2><Link href={featureVisible("/discover",hidden)?"/discover":"/my-movie-house#dashboard-recommendations"} className="button-secondary">More movie discoveries →</Link></div><p className="omh-section-note">Unrated movies in genres you have rated highly.</p>{!ownResult||!libraryResult?<p className="omh-home-empty" role="status">Recommendations temporarily unavailable.</p>:suggested.length?<RankedFilms films={suggested}/>:<p className="omh-home-empty">Rate a few movies to discover suggestions based on your tastes.</p>}</section>}
   {communityVisible&&<section className="omh-dashboard-section"><div className="omh-section-heading"><h2>Friends &amp; Family</h2><Link className="button-secondary" href="/community">Community hub →</Link></div><div className="omh-home-card-grid">{monthlyVisible&&<article className="account-card"><h3>Movie of the Month</h3><p>{ballot.error?"Temporarily unavailable.":ballot.data?(ballot.data.phase==="nominations"?"Nominations are open.":ballot.data.phase==="voting"?"Voting is open.":"View the latest ballot and results."):"No current ballot."}</p><Link href="/movie-of-the-month">Open Movie of the Month →</Link></article>}<article className="account-card"><h3>Friends & family</h3><p>{requests.error?"Friend requests unavailable.":(requests.count??0)+" incoming friend requests"}</p><div className="omh-home-links"><Link href="/friends">Friends →</Link><Link href="/friends#invite-friends">Invite friends to join →</Link><Link href="/families">Family groups →</Link>{featureVisible("/events",hidden)&&<Link href="/events">Movie nights →</Link>}</div></article></div></section>}
   {activityVisible&&<ConnectionActivity limit={6}/>}
   {!hidden.includes("discover")&&<section className="omh-dashboard-section"><div className="omh-section-heading"><h2>Community Top 10</h2><Link href="/rankings" className="button-secondary">All rankings →</Link></div><p className="omh-section-note">Community averages include ratings from at least three distinct members, regardless of individual rating privacy. Test accounts are excluded.</p>{libraryResult?<RankedFilms films={topCommunity(films,10)} ranked/>:<p className="omh-home-empty" role="status">Rankings temporarily unavailable.</p>}</section>}
   {!hidden.includes("home_recent")&&<section className="omh-dashboard-section"><div className="omh-section-heading"><h2>Recently added movies</h2><Link href="/movies" className="button-secondary">Movie Catalog →</Link></div>{libraryResult?<RankedFilms films={recent}/>:<p className="omh-home-empty" role="status">Catalog preview temporarily unavailable.</p>}</section>}
   {[
    {title:"My Movie House",links:[["Personal dashboard","/my-movie-house"],["Movie Diary","/my-movie-house/library#diary"],["My Lists","/my-movie-house/library#lists"],["People I Follow","/my-movie-house/following"],["Private Movie Titles","/my-movie-house/personal-titles"],["Achievements","/my-movie-house/achievements"],["Annual Recap","/my-movie-house/recap"]]},
    {title:"Explore Cinema",links:[["Movie Rankings","/rankings"],["Pick My Movie","/random"],["Seasonal Collections","/collections"],["Compare Movies","/compare"],["People of Cinema","/people"],["Cinema Timeline","/timeline"],["Awards & Recognition","/awards"],["Actor & Director Rankings","/rankings/people"]]},
    {title:"Fun & Activities",links:[["Movie of the Month","/movie-of-the-month"],["Trivia Battle","/trivia"],["Viewing Challenges","/my-movie-house/challenges"],["Film Education","/education"],["Classrooms","/classrooms"]]}
   ].map(({title,links})=>{const visible=links.filter(([,href])=>featureVisible(href,hidden));return visible.length?<details key={title} className="account-card omh-secondary-section"><summary>{title}</summary><div className="omh-link-grid">{visible.map(([label,href])=><Link href={href} key={href}>{label} →</Link>)}</div></details>:null;})}
   {!welcome.dismissed&&<section className="account-card omh-home-start"><h2>{ratedCount===0?"Make yourself at home":"Your getting-started checklist"}</h2><p>{welcome.done.length} of {welcomeSteps.length} optional steps marked complete. Learn the features at your own pace.</p><progress value={welcome.done.length} max={welcomeSteps.length} aria-label="Welcome checklist progress"/><div className="omh-home-links"><Link className="button-primary" href="/start">{welcome.done.length?"Continue checklist":"Get started"} →</Link><form action={saveWelcome}><input type="hidden" name="fromHome" value="yes"/><button type="submit" name="intent" value="dismiss" className="button-secondary">Hide for now</button></form></div></section>}
   <details className="account-card omh-secondary-section"><summary>Account &amp; Settings</summary><div className="omh-link-grid"><Link href="/profile">Account settings →</Link><Link href="/profile/features">Customize my home →</Link><Link href="/guide">Feature guide →</Link><Link href="/install">Install on my phone →</Link></div></details>
  </div>
 </main>;
}
