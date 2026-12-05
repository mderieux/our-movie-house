import Link from "next/link";
import {getRenderUser} from "../lib/supabase/server";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import {featureVisible} from "../lib/feature-preferences";
import {loadLibrary,topCommunity} from "../lib/library";
import RankedFilms from "../components/ranked-films";
import BrandLogo from "../components/brand-logo";
export const metadata={title:"Explore Cinema | Our Movie House",description:"Discover cinema through curated collections, community favorites, film history and the people behind the movies."};
const tools=[
 ["Learn & Play","Trivia, film education and viewing challenges.","/learn","?"],
 ["Suggest a Classic","Suggest a film for the shared catalog.","/movies/suggest","+"],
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
  <header className="omh-editorial-page-head"><div><div className="eyebrow">The shared cinema experience</div><h1 className="omh-page-title">Explore Cinema</h1><p>Discover timeless films, the people behind them, and the art of cinema.</p></div><div className="omh-editorial-brand"><BrandLogo variant="icon"/></div></header>
  {rankingsVisible&&<section className="omh-dashboard-section"><div className="omh-section-heading"><h2>Community Favorites</h2><Link href="/rankings" className="button-secondary">All rankings →</Link></div><p className="omh-section-note">Only films rated by at least three genuine members qualify.</p>{films?<RankedFilms films={topCommunity(films,6)} ranked/>:<p role="status">Community favorites temporarily unavailable.</p>}</section>}
  <section className="omh-dashboard-section"><h2>Explore the art of cinema</h2><div className="omh-explore-editorial-grid">{tools.filter(([, ,href])=>["/learn","/people","/timeline","/collections"].includes(href)&&featureVisible(href,hidden)).map(([title,description,href,icon])=><Link key={href} href={href} className="omh-explore-editorial-link"><span aria-hidden="true">{icon}</span><div><strong>{title}</strong><small>{description}</small></div></Link>)}</div>
  <details className="omh-film-next-details"><summary>More ways to discover movies</summary><div className="omh-link-grid"><Link href="/movies">Movie Catalog →</Link>{tools.filter(([, ,href])=>!["/learn","/people","/timeline","/collections"].includes(href)&&featureVisible(href,hidden)).map(([title,,href])=><Link key={href} href={href}>{title} →</Link>)}</div></details></section>
  {featureVisible("/discover",hidden)&&<section className="account-card"><h2>My Movie Discovery</h2><p>Find suggestions based on your ratings, viewing history, watchlist and shared family favorites.</p><Link href={user?"/discover":"/login?next=%2Fdiscover"} className="button-primary">{user?"Open My Movie Discovery":"Sign in for personal suggestions"} →</Link></section>}
 </div></main>;
}
