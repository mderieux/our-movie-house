import CatalogImage from "./components/catalog-image";
import {publicMetadata} from "./lib/seo";
import Link from "next/link";
import {getHiddenFeatures} from "./lib/feature-preferences-server";
import MemberHome from "./components/member-home";
import {normalizeWelcome,welcomeKey} from "./lib/welcome";
import {getCachedPublicMovies as getMovies} from "./lib/public-catalog-cache";
import {createClient,getRenderUser} from "./lib/supabase/server";
import type {Movie} from "./MovieCollection";

export const metadata=publicMetadata("Discover Great Movies","Discover classic cinema, build your movie collection and share the experience with a free membership.","/");
const join="/login?next=%2F#auth-register";
const benefits=[
 ["Discover classics","Explore the golden age of cinema, the stories behind the films and the artists who made them.","film"],
 ["Connect with family","Share your favorite movies, compare ratings and make movie nights a tradition.","family"],
 ["Rate with purpose","Look beyond a single star rating with a thoughtful six-category film rubric.","rating"],
 ["Build your collection","Keep track of what you own, in every format, and save films you want to watch.","collection"],
] as const;
const sampleTitles=["Casablanca","Rear Window","It's a Wonderful Life","The African Queen","The Philadelphia Story"];
function Poster({film,featured=false}:{film:Movie;featured?:boolean}){
 return <div className="movie-poster">{film.poster_url?<CatalogImage thumbnailWidth={500} src={film.poster_url} alt={film.title+" poster"} loading={featured?"eager":"lazy"} fetchPriority={featured?"high":undefined} width={200} height={300}/>:<div className="poster-placeholder"><strong>{film.title}</strong><small>{film.release_year}</small></div>}</div>;
}
export default async function Home(){
 const supabase=await createClient();
 const {data:{user}}=await getRenderUser();
 const hidden=await getHiddenFeatures(user);
 if(user)return <MemberHome userId={user.id} hidden={hidden} welcome={normalizeWelcome(user.user_metadata?.[welcomeKey])}/>;
 const [movies,{data:featureSetting}]=await Promise.all([
  getMovies().catch(error=>{console.error("Unable to load landing film preview:",error);return [];}) as Promise<Movie[]>,
  supabase.from("omh_featured_film").select("movie_id").eq("singleton",true).maybeSingle(),
 ]);
 const pool=[...movies].sort((a,b)=>a.id.localeCompare(b.id));
 const pinned=pool.find(m=>m.id===featureSetting?.movie_id);
 const featured=pinned??(pool.length?pool[Math.floor(Date.now()/604800000)%pool.length]:null);
 const chosen=sampleTitles.flatMap(title=>{const film=pool.find(m=>m.title.toLowerCase()===title.toLowerCase());return film?[film]:[]});
 const preview=[...new Map([...chosen,...pool.filter(m=>m.poster_url),...pool].filter(m=>m.id!==featured?.id).map(m=>[m.id,m] as const)).values()].slice(0,3);
 return <main className="omh-home-page omh-landing" data-home-audience="guest">
  <section className="omh-landing-hero" id="home">
   <div className={"container omh-landing-hero-inner"+(featured?"":" omh-landing-no-feature")}>
    <div className="omh-landing-intro"><div className="eyebrow">A home for cinema lovers</div>
     <h1>Great movies. Timeless stories. <span>Shared experiences.</span></h1>
     <p>Rediscover classic cinema, make a record of the movies you love, and share the experience with family and friends.</p>
     <div className="omh-landing-actions"><Link href={join} className="button-primary omh-landing-join">Join free</Link><Link href="/movies" className="omh-outline-button">Explore movies</Link></div>
     <p className="omh-landing-reassurance">Free membership · No subscription · Browse without an account</p>
    </div>
    {featured&&<Link className="omh-landing-feature" href={"/movies/"+featured.id}><Poster film={featured} featured/><div><div className="eyebrow">{pinned?"Editor’s selection":"Movie of the Week"}</div><h2>{featured.title}</h2><p>{featured.release_year} · {[featured.genre_1,featured.genre_2].filter(Boolean).join(" / ")}</p><span>Discover the film →</span></div></Link>}
   </div>
  </section>
  <section className="omh-landing-section" aria-labelledby="landing-benefits"><div className="container">
   <div className="omh-landing-heading"><div className="eyebrow">More than a movie database</div><h2 id="landing-benefits">Make cinema your own</h2><p>Great films are worth discovering, understanding and sharing.</p></div>
   <div className="omh-landing-benefits">{benefits.map(([title,description,icon],i)=><article className="omh-landing-benefit" key={title} id={i===1?"community":undefined}><span className="omh-landing-symbol" aria-hidden="true">{icon==="film"?"▣":icon==="family"?"◎":icon==="rating"?"★":"▤"}</span><h3>{title}</h3><p>{description}</p></article>)}</div>
  </div></section>
  <section className="omh-landing-section omh-landing-members"><div className="container omh-landing-member-inner">
   <div><div className="eyebrow">Your own movie house</div><h2>Make every movie night count.</h2><p>Save films for later, log what you've watched, organize your collection, and bring your favorite people along. Your sharing choices stay in your control.</p></div>
   <div><ul className="omh-landing-feature-list"><li>Personal watchlist &amp; movie diary</li><li>Ownership by format</li><li>Ratings &amp; recommendations</li><li>Friends &amp; family groups</li><li>Movie of the Month</li><li>Trivia Battle</li></ul><Link href="/guide" className="omh-landing-text-link">See what members can do →</Link></div>
  </div></section>
  <section className="omh-landing-section" id="movies"><div className="container">
   <div className="omh-landing-heading"><div className="eyebrow">Rediscover the magic</div><h2>Stories worth revisiting</h2><p>Our curated public collection focuses on films released before 1970.</p></div>
   {preview.length>0&&<div className="omh-landing-preview">{preview.map(film=><Link className="omh-landing-poster-card" href={"/movies/"+film.id} key={film.id}><Poster film={film}/><h3>{film.title}</h3><p>{film.release_year}</p></Link>)}</div>}
   <div className="omh-landing-catalog-links" id="movie-search"><Link href="/movies" className="button-secondary">Browse all movies →</Link><Link href="/people" id="people">People of Cinema</Link><Link href="/timeline" id="timeline">Film history</Link></div>
  </div></section>
  <section className="omh-landing-close"><div className="container"><div className="eyebrow">Pull up a chair</div><h2>Your movie house awaits.</h2><p>Start your own movie history, share discoveries and celebrate the films that stay with us.</p><Link href={join} className="button-primary omh-landing-join">Create your free account</Link><p className="omh-landing-reassurance">Free membership. No subscription.</p><Link href="/about" className="omh-landing-text-link">Learn why we exist →</Link></div></section>
 </main>;
}
