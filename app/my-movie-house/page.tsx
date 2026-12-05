import Link from "next/link";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import {featureVisible} from "../lib/feature-preferences";
import {redirect} from "next/navigation";
import {createClient,getRenderUser} from "../lib/supabase/server";
import {loadLibrary,loadOwnRatings} from "../lib/library";
import RankedFilms from "../components/ranked-films";
import CatalogImage from "../components/catalog-image";
import {EventTime} from "../events/EventTime";
import type {LibraryMovie} from "../lib/library";
import {personalizedFilms} from "../lib/discovery";
import {validProfileAvatar} from "../lib/profile-avatar";
export default async function MyMovieHouse(){
  const s=await createClient();const {data:{user}}=await getRenderUser();if(!user)redirect("/login");
  const [hidden, {count:watchlistCount,error:watchlistError}, {data:diaryRows,error:diaryError}, {data:ownershipStats,error:ownedError}, libraryAndRatings]=await Promise.all([
    getHiddenFeatures(user),
    s.from("watchlist_items").select("id",{count:"exact",head:true}).eq("user_id",user.id),
    s.from("omh_diary_entries").select("movie_id").eq("user_id",user.id).limit(1000),
    s.rpc("omh_collection_stats").maybeSingle(),
    Promise.all([loadLibrary(),loadOwnRatings()]).catch(()=>null),
  ]);
  const [profile,watchlistRows,notifications,requests,upcomingEvents,directMessages,familyMessages]=await Promise.all([
    s.rpc("get_shared_profile",{p_target:user.id}).maybeSingle().overrideTypes<{display_name:string;avatar_url:string|null},{merge:false}>(),
    (!hidden.includes("home_watchlist")||featureVisible("/discover",hidden))?s.from("watchlist_items").select("movie_id").eq("user_id",user.id).order("created_at",{ascending:false}).order("id").limit(1000):Promise.resolve({data:[],error:null}),
    !hidden.includes("home_overview")?s.from("member_notifications").select("id",{count:"exact",head:true}).eq("user_id",user.id).is("read_at",null).is("archived_at",null):Promise.resolve({count:null,error:null}),
    !hidden.includes("community")?s.from("friend_requests").select("id",{count:"exact",head:true}).eq("to_user_id",user.id).eq("status","pending"):Promise.resolve({count:null,error:null}),
    featureVisible("/events",hidden)?s.from("movie_nights").select("id,title,starts_at").eq("cancelled",false).gt("starts_at",new Date().toISOString()).order("starts_at").limit(6):Promise.resolve({data:[],error:null}),
    s.from("omh_direct_messages").select("id",{count:"exact",head:true}).eq("recipient_id",user.id).is("read_at",null),
    s.rpc("omh_family_message_summary"),
  ]);
  const messageCount=(directMessages.count??0)+(familyMessages.data??[]).reduce((sum:number,row:{unread_count:number|string;muted:boolean})=>sum+(row.muted?0:Number(row.unread_count)||0),0);
  let movies:LibraryMovie[]=[];let ratings:Record<string,number>={};let failed=false;let again:Record<string,boolean>={};
  if(libraryAndRatings){const [library,own]=libraryAndRatings;movies=library;ratings=own.ratings;again=own.again;}else{failed=true;}
  const scores=Object.values(ratings), average=scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null;
  const rated=movies.filter(m=>ratings[m.id]!=null).sort((a,b)=>ratings[b.id]-ratings[a.id]||a.title.localeCompare(b.title));
  const genres=new Map<string,{sum:number,count:number}>();
  for(const m of rated)for(const g of new Set([m.genre_1,m.genre_2]))if(g){const old=genres.get(g)??{sum:0,count:0};genres.set(g,{sum:old.sum+ratings[m.id],count:old.count+1});}
  const preferences=[...genres].sort((a,b)=>b[1].sum/b[1].count-a[1].sum/a[1].count||b[1].count-a[1].count);
  const watched=new Set<string>((diaryRows??[]).map(r=>r.movie_id));
  const savedIds=new Set<string>((watchlistRows.data??[]).map(r=>r.movie_id));
  const saved=movies.filter(m=>savedIds.has(m.id));
  const discovery=personalizedFilms(movies,ratings,watched,savedIds);
  const complete=!failed&&!diaryError&&(diaryRows?.length??0)<1000&&!watchlistRows.error&&(watchlistRows.data?.length??0)<1000;
  const suggested=complete?discovery.recommended:[];
  const dailyPick=complete?discovery.dailyPick:null;
  const displayName=profile.data?.display_name?.trim()||(typeof user.user_metadata?.display_name==="string"?user.user_metadata.display_name.trim():"");
  const firstName=displayName.split(/\s+/)[0];
  const avatar=profile.data?.avatar_url&&validProfileAvatar(profile.data.avatar_url)?profile.data.avatar_url:null;
  const initial=Array.from(displayName||"Member")[0]?.toUpperCase()||"M";
  const decades=new Map<number,{count:number;sum:number}>();
  for(const m of rated)if(m.release_year!==null){const decade=Math.floor(m.release_year/10)*10;const v=decades.get(decade)??{count:0,sum:0};decades.set(decade,{count:v.count+1,sum:v.sum+ratings[m.id]});}
  const decadeStats=[...decades].sort((a,b)=>a[0]-b[0]);
  const rewatchCount=rated.filter(m=>again[m.id]).length;
  const distribution=Array.from({length:10},(_,i)=>({min:i+1,count:scores.filter(score=>score>=i+1&&(i===9?score<=10:score<i+2)).length})).filter(r=>r.count>0);
  const runtimeById=new Map(movies.map(m=>[m.id,m.runtime_minutes]));
  const knownViewings=(diaryRows??[]).filter(r=>{const n=runtimeById.get(r.movie_id);return typeof n==="number"&&n>0;});
  const totalMinutes=knownViewings.reduce((sum,r)=>sum+(runtimeById.get(r.movie_id)??0),0);
  const showTonightPick=featureVisible("/discover",hidden);
  return <main className="section omh-member-dashboard"><style>{tonightPickStyles}</style><div className="container"><div className={"omh-personal-header"+(showTonightPick?" has-tonight-pick":"")}><div className="omh-personal-identity" style={{display:"flex",alignItems:"center",gap:"clamp(14px,3vw,26px)",margin:"16px 0 20px"}}><Link href="/profile#profile-account" aria-label="Edit my profile picture" title="Edit my profile picture" style={{display:"flex",flexDirection:"column",alignItems:"center",gap:6,flexShrink:0,color:"var(--burgundy)"}}><span className="friend-avatar" aria-hidden="true" style={{position:"relative",width:"clamp(68px,10vw,112px)",height:"clamp(68px,10vw,112px)",flexBasis:"auto",fontSize:"clamp(25px,4vw,40px)",border:"2px solid var(--gold)"}}>{initial}{avatar&&<img src={avatar} alt="" referrerPolicy="no-referrer" style={{position:"absolute",inset:0}}/>}</span><small style={{fontSize:12,textDecoration:"underline",textUnderlineOffset:3}}>Edit photo</small></Link><div style={{minWidth:0}}><div className="eyebrow">{firstName?firstName+"’s cinema journey":"Your personal cinema space"}</div><h1 className="omh-page-title" style={{margin:"4px 0 8px",overflowWrap:"anywhere"}}>My Movie House</h1><p className="account-intro" style={{margin:0}}>My movies. My memories. My discoveries.</p></div></div>
  {showTonightPick&&<section className="omh-tonight-pick" aria-labelledby="tonight-pick-title"><h2 id="tonight-pick-title">Tonight’s Movie Pick</h2>{dailyPick?<Link className="omh-tonight-pick-film" href={"/movies/"+dailyPick.id}><div className="omh-tonight-pick-poster">{dailyPick.poster_url?<CatalogImage thumbnailWidth={330} src={dailyPick.poster_url} alt={dailyPick.title+" poster"} width={72} height={108} loading="eager" decoding="async"/>:<div className="omh-tonight-pick-placeholder" aria-hidden="true">▣</div>}</div><div className="omh-tonight-pick-copy"><h3>{dailyPick.title}</h3>{dailyPick.release_year!=null&&<p>{dailyPick.release_year}</p>}<span>View movie →</span></div></Link>:<p className="omh-tonight-pick-empty">{complete?"Find your next movie in Discovery.":"Movie pick temporarily unavailable."}</p>}<Link className="omh-tonight-pick-more" href="/discover#tonights-pick">Discover more →</Link></section>}
  </div>{failed&&<p role="alert" className="account-alert account-error">Some movie data could not be loaded.</p>}
  <nav className="omh-ownership-quicklinks" aria-label="Movie Ownership shortcuts"><Link href="/my-movie-house/collection" className="button-primary">My Private Collection</Link><Link href="/my-movie-house/collection?mode=check" className="button-secondary">Do I Own It? / Add a movie</Link><Link href="/my-movie-house/collection/family" className="button-secondary">Family Libraries</Link></nav>
  {!hidden.includes("community")&&<Link href="/messages" className="omh-home-action" style={{margin:"12px 0"}}><span aria-hidden="true">✉</span><div><strong>My Messages{messageCount>0?" · "+messageCount+" unread":""}</strong><small>Friends and private family conversations</small></div></Link>}

  {!hidden.includes("home_overview")&&<div className="omh-stat-grid">{[["Movies rated",failed?"—":String(scores.length)],["Average rating",failed||average===null?"—":average.toFixed(3)],["Watchlist",watchlistError?"—":String(watchlistCount??0)],["Highest-rated genre",failed?"—":preferences[0]?.[0]??"—"],["Movies owned",ownedError?"—":String((ownershipStats as {films?:number}|null)?.films??0)],["Logged viewings",diaryError?"—":String(diaryRows?.length??0)+(diaryRows?.length===1000?"+":"")],["Unread notifications",notifications.error?"—":String(notifications.count??0)]].map(([label,value])=><div className="omh-stat" key={label}><span className="detail-label">{label}</span><strong>{value}</strong></div>)}</div>}
  {featureVisible("/events",hidden)&&<section className="omh-dashboard-section" id="my-upcoming-events"><div className="omh-section-heading"><h2>My Upcoming Movie Nights</h2><Link href="/events" className="button-secondary">All movie nights →</Link></div>{upcomingEvents.error?<p role="status">Upcoming events unavailable.</p>:(upcomingEvents.data??[]).length?<div className="omh-home-card-grid">{(upcomingEvents.data??[]).map(e=><Link key={e.id} className="omh-home-action" href={"/events?event="+e.id+"#event-"+e.id}><span aria-hidden="true">◷</span><div><strong>{e.title}</strong><small><EventTime value={e.starts_at}/></small></div></Link>)}</div>:<p className="detail-muted">No upcoming movie nights. <Link href="/events#event-plan">Plan one →</Link></p>}</section>}
  {!hidden.includes("community")&&!requests.error&&Boolean(requests.count)&&<p className="account-card"><Link href="/my-movie-house/connections#connection-updates">{requests.count} pending friend request{requests.count===1?"":"s"} →</Link></p>}
  {!hidden.includes("home_watchlist")&&<section className="omh-dashboard-section"><div className="omh-section-heading"><h2>From My Watchlist</h2><Link href="/watchlist" className="button-secondary">My Watchlist →</Link></div>{watchlistRows.error||failed?<p role="status">Watchlist preview unavailable.</p>:saved.length?<RankedFilms films={saved.slice(0,6)}/>:<p className="detail-muted">Save a movie to begin your watchlist.</p>}</section>}
  <section id="dashboard-ratings" className="omh-dashboard-section"><div className="omh-section-heading"><h2>My highest-rated movies</h2><Link className="button-secondary" href="/my-movie-house/rankings">All my movie rankings →</Link></div><div className="omh-film-shelf">{rated.slice(0,6).map(m=><Link key={m.id} className="omh-shelf-card" href={"/movies/"+m.id}><div className="movie-poster">{m.poster_url?<CatalogImage thumbnailWidth={500} src={m.poster_url} alt={m.title+" poster"} loading="lazy" decoding="async"/>:<div className="poster-placeholder"><strong>{m.title}</strong></div>}</div><h3>{m.title}</h3><p className="omh-score">★ {ratings[m.id].toFixed(3)}</p></Link>)}</div>{!rated.length&&!failed&&<p className="omh-personal-empty">Rate films to build your personal rankings.</p>}</section>
  {!hidden.includes("recommendations")&&<section id="dashboard-recommendations" className="omh-dashboard-section"><div className="omh-section-heading"><h2>Recommended for me</h2>{featureVisible("/discover",hidden)&&<Link href="/discover" className="button-secondary">Explore Movie Discovery →</Link>}</div><p className="omh-section-note">Unrated films in genres you have rated highly. Recommendations use your own genre ratings, with the public community score as a tie-breaker.</p><RankedFilms films={suggested}/>{suggested.length>0&&<details><summary>Why these films?</summary>{suggested.map(m=><p key={m.id}><Link href={"/movies/"+m.id}>{m.title}</Link> — matches {[...new Set([m.genre_1,m.genre_2])].filter(g=>g&&genres.has(g)).join(", ")}.</p>)}</details>}{!suggested.length&&<Link className="button-secondary" href="/discover#recommended-for-you">Explore starting points in My Movie Discovery →</Link>}</section>}
  <details id="dashboard-tools" className="account-card omh-secondary-section"><summary>My Everyday Tools</summary><div className="omh-link-grid omh-member-dashboard-links">{[["My Ratings","/my-movie-house/ratings"],["My Movie Rankings","/my-movie-house/rankings"],["My Movie Library","/my-movie-house/collection"],["My Watchlist","/watchlist"],["My Movie Diary","/my-movie-house/library#diary"],["My Movie Discovery","/discover"],["Do I Own It?","/my-movie-house/collection?mode=check"],["My Messages","/messages"],["My Connections","/my-movie-house/connections"],["My Movie Nights","/events"],["My Lists","/my-movie-house/library#lists"],["People I Follow","/my-movie-house/following"],["My Notifications","/notifications"],["My Settings","/profile"]].filter(([,href])=>featureVisible(href,hidden)).map(([label,href])=><Link key={label} href={href}>{label} →</Link>)}</div></details>
  {!hidden.includes("statistics")&&<><section id="dashboard-statistics" className="omh-dashboard-section"><h2>Genre statistics</h2>{preferences.length?<div className="omh-stat-grid">{preferences.map(([g,v])=><div className="omh-stat" key={g}><span className="detail-label">{g}</span><strong>{(v.sum/v.count).toFixed(3)}</strong><small>{v.count} rated</small></div>)}</div>:<p className="omh-personal-empty">Rate more films to see your genre averages.</p>}</section>
  <section className="omh-dashboard-section"><h2>My cinema statistics</h2><div className="omh-stat-grid"><div className="omh-stat"><span className="detail-label">Would watch again</span><strong>{failed?"—":rewatchCount}</strong><small>Rated films marked for rewatching</small></div><div className="omh-stat"><span className="detail-label">Estimated cinema hours</span><strong>{failed||diaryError?"—":(totalMinutes/60).toFixed(1)}</strong><small>Known catalog runtimes for {knownViewings.length} logged viewings{diaryRows?.length===1000?" (first 1,000 entries)":""}</small></div></div>
  <h3>Ratings by decade</h3>{decadeStats.length?<div className="omh-stat-grid">{decadeStats.map(([d,v])=><div className="omh-stat" key={d}><span className="detail-label">{d}s</span><strong>{(v.sum/v.count).toFixed(3)}</strong><small>{v.count} rated</small></div>)}</div>:<p className="omh-personal-empty">No decade statistics yet.</p>}
  <h3>Rating distribution</h3>{distribution.length?<div className="omh-distribution">{distribution.map(r=><div key={r.min}><span>{r.min===10?"10":r.min+"–<"+(r.min+1)}</span><meter min={0} max={scores.length} value={r.count} aria-label={r.count+" movies"}/><span>{r.count}</span></div>)}</div>:<p className="omh-personal-empty">Rate movies to see your rating distribution.</p>}
  <p className="omh-section-note">Viewing time is estimated from film runtimes, not tracked playback. Entries without a known runtime are excluded.</p></section></>}
  {featureVisible("/discover",hidden)&&<section className="omh-dashboard-section"><h2>My Movie Discoveries</h2><div className="omh-link-grid">{[["Hidden Gems","/discover#hidden-gems"],["Because You Enjoyed…","/discover#related-movies"],["Explore a Decade","/discover#decade-results"],...(!hidden.includes("community")?[["Family Favorites","/discover#family-favorites"]]:[]),...(featureVisible("/people",hidden)?[["Actors & Actresses","/discover#favorite-performers"],["Discover a Director","/discover#favorite-directors"]]:[])].map(([label,href])=><Link key={href} href={href}>{label} →</Link>)}</div></section>}
  <details className="account-card omh-secondary-section"><summary>My other movie tools</summary><div className="omh-link-grid">{[["Learn & Play","/learn"],["My achievements","/my-movie-house/achievements"],["Annual cinema recap","/my-movie-house/recap"],["Private movie titles","/my-movie-house/personal-titles"]].filter(([,href])=>featureVisible(href,hidden)).map(([label,href])=><Link key={label} href={href}>{label} →</Link>)}</div></details>
  <details className="account-card omh-secondary-section"><summary>Account &amp; help</summary><div className="omh-link-grid"><Link href="/profile#privacy">Account settings →</Link><Link href="/profile/features">Customize features →</Link><Link href="/guide">Feature guide →</Link></div></details>
  </div></main>;
}

const tonightPickStyles=`
.omh-member-dashboard .omh-ownership-quicklinks{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}
.omh-member-dashboard .omh-ownership-quicklinks a{min-height:44px;display:inline-flex;align-items:center;justify-content:center;text-align:center}
@media(max-width:540px){.omh-member-dashboard .omh-ownership-quicklinks a{flex:1 1 140px}}

#omh-page-content .omh-member-dashboard .omh-personal-header{display:grid;grid-template-columns:minmax(0,1fr);align-items:center;gap:12px;margin:0 0 18px;min-width:0}
#omh-page-content .omh-member-dashboard .omh-personal-header.has-tonight-pick{grid-template-columns:minmax(0,1fr) minmax(0,300px);gap:clamp(12px,3vw,28px);align-items:center}
#omh-page-content .omh-member-dashboard .omh-personal-header .omh-personal-identity{margin:0!important;min-width:0}
.omh-member-dashboard .omh-tonight-pick{min-width:0;max-width:100%;padding:12px 14px;border:1px solid var(--border);border-top:3px solid var(--gold);border-radius:var(--card-radius);background:var(--surface)}
.omh-member-dashboard .omh-tonight-pick h2{font-size:12px;text-transform:uppercase;letter-spacing:.075em;font-weight:700;color:var(--burgundy);line-height:1.3;margin:0 0 8px}
.omh-member-dashboard .omh-tonight-pick-film{display:grid;grid-template-columns:64px minmax(0,1fr);align-items:center;gap:12px;text-decoration:none;color:var(--burgundy)}
.omh-member-dashboard .omh-tonight-pick-poster{width:64px;height:96px;overflow:hidden;border-radius:4px;background:#302528}
.omh-member-dashboard .omh-tonight-pick-poster img{width:100%;height:100%;display:block;object-fit:contain}
.omh-member-dashboard .omh-tonight-pick-placeholder{display:grid;place-items:center;height:100%;color:#e8c689;font-size:24px}
.omh-member-dashboard .omh-tonight-pick-copy{min-width:0}
.omh-member-dashboard .omh-tonight-pick h3{font-size:clamp(17px,2vw,22px);line-height:1.2;overflow-wrap:anywhere;margin:0 0 4px}
.omh-member-dashboard .omh-tonight-pick-copy p{font-size:13px;color:var(--muted);margin:0 0 6px}
.omh-member-dashboard .omh-tonight-pick-copy span,.omh-member-dashboard .omh-tonight-pick-more{font-size:12px;font-weight:600;color:var(--burgundy)}
.omh-member-dashboard .omh-tonight-pick-more{display:flex;justify-content:flex-end;align-items:center;min-height:32px;margin-top:4px;text-decoration:underline;text-underline-offset:3px}
.omh-member-dashboard .omh-tonight-pick-empty{font-size:13px;color:var(--muted);margin:0}
.omh-member-dashboard .omh-tonight-pick-film:focus-visible,.omh-member-dashboard .omh-tonight-pick-more:focus-visible{outline:2px solid var(--burgundy);outline-offset:3px}
@media(max-width:720px){#omh-page-content .omh-member-dashboard .omh-personal-header.has-tonight-pick{grid-template-columns:minmax(0,1fr);gap:12px}.omh-member-dashboard .omh-tonight-pick{padding:10px 12px}.omh-member-dashboard .omh-tonight-pick-more{min-height:44px}.omh-member-dashboard .omh-tonight-pick-film{grid-template-columns:52px minmax(0,1fr)}.omh-member-dashboard .omh-tonight-pick-poster{width:52px;height:78px}}
html[data-omh-view=mobile] #omh-page-content .omh-member-dashboard .omh-personal-header.has-tonight-pick{grid-template-columns:minmax(0,1fr);gap:12px}
html[data-omh-view=mobile] #omh-page-content .omh-member-dashboard .omh-tonight-pick-more{min-height:44px}
`;
