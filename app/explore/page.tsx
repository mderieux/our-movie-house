import Link from "next/link";
import {getRenderUser} from "../lib/supabase/server";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import {featureVisible} from "../lib/feature-preferences";
import {loadLibrary,topCommunity} from "../lib/library";
import RankedFilms from "../components/ranked-films";
export const metadata={title:"Explore Cinema | Our Movie House",description:"Discover cinema through curated collections, community favorites, film history and the people behind the movies."};
const tools=[
 ["Seasonal & Themed Collections","Find films for the season, a favorite genre or a particular mood.","/collections","▤"],
 ["Community Movie Rankings","Explore films rated by the Our Movie House community.","/rankings","★"],
 ["Pick My Movie","Let chance choose a title from the catalog.","/random","↻"],
 ["Cinema Timeline","Travel through the history of cinema by decade.","/timeline","◷"],
 ["People of Cinema","Meet the actors, actresses and filmmakers behind the movies.","/people","◎"],
 ["Awards & Recognition","Explore recorded awards and nominations.","/awards","☆"],
 ["Compare Movies","Explore films side by side.","/compare","⇄"],
 ["Actor & Director Rankings","Explore community-rated filmographies.","/rankings/people","★"],
] as const;
export default async function ExploreCinema(){
 const {data:{user}}=await getRenderUser(),hidden=await getHiddenFeatures(user);
 const rankingsVisible=featureVisible("/rankings",hidden);
 const films=rankingsVisible?await loadLibrary().catch(()=>null):null;
 return <main className="section omh-community-page"><div className="container">
  <Link href="/" className="back-link">← Our Movie House</Link><div className="eyebrow">The shared cinema experience</div><h1 className="omh-page-title">Explore Cinema</h1><p className="account-intro">Discover timeless films, the people behind them and the history of the movies. These tools are shared with everyone, not based on your personal ratings.</p>
  <div className="omh-home-card-grid"><Link href="/movies" className="omh-home-action"><span aria-hidden="true">▣</span><div><strong>Movie Catalog</strong><small>Browse the complete shared collection.</small></div></Link>{tools.filter(([, ,href])=>featureVisible(href,hidden)).map(([title,description,href,icon])=><Link key={href} href={href} className="omh-home-action"><span aria-hidden="true">{icon}</span><div><strong>{title}</strong><small>{description}</small></div></Link>)}</div>
  {rankingsVisible&&<section className="omh-dashboard-section"><div className="omh-section-heading"><h2>Community Favorites</h2><Link href="/rankings" className="button-secondary">All rankings →</Link></div><p className="omh-section-note">Only films rated by at least three genuine members qualify.</p>{films?<RankedFilms films={topCommunity(films,6)} ranked/>:<p role="status">Community favorites temporarily unavailable.</p>}</section>}
  {featureVisible("/discover",hidden)&&<section className="account-card"><h2>My Movie Discovery</h2><p>Find suggestions based on your ratings, viewing history, watchlist and shared family favorites.</p><Link href={user?"/discover":"/login?next=%2Fdiscover"} className="button-primary">{user?"Open My Movie Discovery":"Sign in for personal suggestions"} →</Link></section>}
 </div></main>;
}
