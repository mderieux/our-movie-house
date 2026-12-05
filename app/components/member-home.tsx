import Link from "next/link";
import {createClient} from "../lib/supabase/server";
import {loadLibrary,topCommunity,type LibraryMovie} from "../lib/library";
import {featureVisible,type HiddenFeatures} from "../lib/feature-preferences";
import RankedFilms from "./ranked-films";
import CatalogImage from "./catalog-image";
import {normalizeWelcome,welcomeSteps} from "../lib/welcome";
import {saveWelcome} from "../start/actions";

const shortcuts=[
 ["Movie Catalog","Explore the shared collection","/movies","▣"],
 ["Friends & Family","Enjoy cinema together","/community","◎"],
 ["Movie Nights","Plan and share a screening","/events","◷"],
 ["Movie of the Month","Nominate, vote and discover","/movie-of-the-month","☆"],
 ["Learn & Play","Trivia, film education and cinema challenges","/learn","?"],
 ["People of Cinema","Meet the people behind the films","/people","◎"],
 ["Cinema Timeline","Explore film history by era","/timeline","◷"],
 ["Explore Cinema","Discover collections, rankings and film history","/explore","▤"],
] as const;
export default async function MemberHome({userId,hidden,welcome}:{userId:string;hidden:HiddenFeatures;welcome:ReturnType<typeof normalizeWelcome>}){
 const s=await createClient();
 const rankingsVisible=!hidden.includes("discover");
 const recentVisible=!hidden.includes("home_recent");
 const monthlyVisible=featureVisible("/movie-of-the-month",hidden);
 const [profile,libraryResult,featureSetting,ballot]=await Promise.all([
  s.from("profiles").select("display_name").eq("id",userId).maybeSingle(),
  loadLibrary(rankingsVisible).catch(()=>null),
  s.from("omh_featured_film").select("movie_id").eq("singleton",true).maybeSingle(),
  monthlyVisible?s.from("omh_monthly_ballots").select("id,month,phase").order("month",{ascending:false}).limit(1).maybeSingle():Promise.resolve({data:null,error:null}),
 ]);
 const films:LibraryMovie[]=libraryResult??[];
 const pool=[...films].sort((a,b)=>a.id.localeCompare(b.id));
 const pinned=pool.find(m=>m.id===featureSetting.data?.movie_id);
 const featured=pinned??(pool.length?pool[Math.floor(Date.now()/604800000)%pool.length]:null);
 const recent=[...films].filter(m=>m.created_at&&Number.isFinite(Date.parse(m.created_at))).sort((a,b)=>Date.parse(b.created_at!)-Date.parse(a.created_at!)||a.title.localeCompare(b.title)||a.id.localeCompare(b.id)).slice(0,6);
 const latest=recentVisible?recent[0]:undefined;
 const firstName=profile.data?.display_name?.trim()?.split(/\s+/)[0];
 return <main className="omh-home-page omh-member-home" data-home-audience="member">
  <style>{latestHeroStyles}</style>
  <section className="omh-member-home-banner"><div className={"container omh-member-hero-grid"+(latest?" omh-member-hero-with-latest":"")}><div className="omh-member-welcome"><div className="eyebrow">{firstName?"Welcome back, "+firstName:"Welcome to the cinema"}</div><h1>Our Movie House</h1><p>Great movies. Timeless stories. Shared experiences.</p><div className="omh-hero-actions"><Link href="/movies" className="button-primary">Browse Movie Catalog</Link><Link href="/my-movie-house" className="omh-outline-button">My Movie House →</Link></div></div>{latest&&<section className="omh-member-feature-panel omh-member-latest-panel" aria-labelledby="latest-film"><h2 id="latest-film">Recently Added Movie</h2><Link className="omh-member-feature" href={"/movies/"+latest.id}><div className="movie-poster">{latest.poster_url?<CatalogImage thumbnailWidth={500} src={latest.poster_url} alt={latest.title+" poster"} loading="eager" width={120} height={180}/>:<div className="poster-placeholder"><strong>{latest.title}</strong></div>}</div><div><h3>{latest.title}</h3><p>{[latest.release_year,latest.genre_1,latest.genre_2].filter(Boolean).join(" · ")}</p><span>Discover the film →</span></div></Link></section>}<section className="omh-member-feature-panel" aria-labelledby="weekly-film"><h2 id="weekly-film">{pinned?"Editor’s Selection":"Movie of the Week"}</h2>{featured?<Link className="omh-member-feature" href={"/movies/"+featured.id}><div className="movie-poster">{featured.poster_url?<CatalogImage thumbnailWidth={500} src={featured.poster_url} alt={featured.title+" poster"} loading="eager" width={120} height={180}/>:<div className="poster-placeholder"><strong>{featured.title}</strong></div>}</div><div><h3>{featured.title}</h3><p>{[featured.release_year,featured.genre_1,featured.genre_2].filter(Boolean).join(" · ")}</p><span>Discover the film →</span></div></Link>:<p role="status">The featured film is temporarily unavailable.</p>}</section></div></section>
  <div className="container omh-home-content">
   <section><h2>Enjoy cinema together</h2><div className="omh-home-card-grid">{shortcuts.filter(([, ,href])=>featureVisible(href,hidden)).map(([title,desc,href,icon])=><Link className="omh-home-action" href={href} key={href}><span aria-hidden="true">{icon}</span><div><strong>{title}</strong><small>{href==="/movie-of-the-month"&&!ballot.error&&ballot.data?(ballot.data.phase==="nominations"?"Nominations are open":ballot.data.phase==="voting"?"Voting is open":desc):desc}</small></div></Link>)}</div></section>
   {rankingsVisible&&<section className="omh-dashboard-section"><div className="omh-section-heading"><h2>Community Top 10</h2><Link href="/rankings" className="button-secondary">All rankings →</Link></div><p className="omh-section-note">Community averages include at least three distinct members; test accounts are excluded.</p>{libraryResult?<RankedFilms films={topCommunity(films,10)} ranked/>:<p role="status">Rankings temporarily unavailable.</p>}</section>}
   {recentVisible&&<section className="omh-dashboard-section"><div className="omh-section-heading"><h2>Recently added movies</h2><Link href="/movies" className="button-secondary">Movie Catalog →</Link></div>{libraryResult?<RankedFilms films={recent}/>:<p role="status">Catalog preview temporarily unavailable.</p>}</section>}
   {[
    {title:"More community activities",links:[["Movie Clubs","/clubs"],["Community Lists","/lists"],["Community Polls","/polls"]]}
   ].map(({title,links})=>{const visible=links.filter(([,href])=>featureVisible(href,hidden));return visible.length?<details key={title} className="account-card omh-secondary-section"><summary>{title}</summary><div className="omh-link-grid">{visible.map(([label,href])=><Link href={href} key={href}>{label} →</Link>)}</div></details>:null;})}
   <section className="account-card omh-secondary-section"><h2>My Movie House</h2><p>Your ratings, rankings, collection, watchlist, personal discoveries and upcoming activities all live in your personal movie house.</p><Link href="/my-movie-house" className="button-primary">Open My Movie House →</Link></section>
   {!welcome.dismissed&&<section className="account-card omh-home-start"><h2>Make yourself at home</h2><p>{welcome.done.length} of {welcomeSteps.length} optional steps marked complete. Learn the features at your own pace.</p><progress value={welcome.done.length} max={welcomeSteps.length} aria-label="Welcome checklist progress"/><div className="omh-home-links"><Link className="button-primary" href="/start">{welcome.done.length?"Continue checklist":"Get started"} →</Link><form action={saveWelcome}><input type="hidden" name="fromHome" value="yes"/><button type="submit" name="intent" value="dismiss" className="button-secondary">Hide for now</button></form></div></section>}
   <p className="omh-home-links"><Link href="/guide">Feature guide →</Link><Link href="/install">Install on my phone →</Link></p>
  </div>
 </main>;
}

const latestHeroStyles=`
.omh-member-home-banner .omh-member-hero-with-latest{grid-template-columns:minmax(0,1.15fr) repeat(2,minmax(0,1fr));gap:clamp(12px,2vw,24px)}
.omh-member-hero-with-latest .omh-member-feature-panel{padding:clamp(12px,1.4vw,16px)}
.omh-member-hero-with-latest .omh-member-feature-panel h2{font-size:clamp(17px,1.7vw,23px)}
.omh-member-hero-with-latest .omh-member-feature-panel .omh-member-feature{grid-template-columns:minmax(54px,82px) minmax(0,1fr);gap:10px}
.omh-member-hero-with-latest .omh-member-feature-panel .omh-member-feature h3{font-size:clamp(17px,1.8vw,25px)}
.omh-member-hero-with-latest .omh-member-feature-panel .omh-member-feature p,.omh-member-hero-with-latest .omh-member-feature-panel .omh-member-feature span{font-size:13px}
@media(max-width:980px){.omh-member-home-banner .omh-member-hero-with-latest{grid-template-columns:repeat(2,minmax(0,1fr))}.omh-member-hero-with-latest .omh-member-welcome{grid-column:1/-1}}
@media(max-width:600px){.omh-member-home-banner .omh-member-hero-with-latest{grid-template-columns:minmax(0,1fr)}}
html[data-omh-view=mobile] .omh-member-home-banner .omh-member-hero-with-latest{grid-template-columns:minmax(0,1fr)}
`;
