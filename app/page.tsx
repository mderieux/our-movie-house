import CatalogImage from "./components/catalog-image";
import {publicMetadata} from "./lib/seo";
export const metadata=publicMetadata("Discover Great Movies","Discover classic cinema, explore film history, and build your own movie collection with a free membership.","/");

import Link from "next/link";
import {getHiddenFeatures} from "./lib/feature-preferences-server";
import {featureVisible} from "./lib/feature-preferences";
import MemberHome from "./components/member-home";
import {normalizeWelcome,welcomeKey} from "./lib/welcome";
import {loadLibrary,topCommunity} from "./lib/library";
import RankedFilms from "./components/ranked-films";
import { getMovies } from "./lib/movies";
import { createClient } from "./lib/supabase/server";
import type { Movie } from "./MovieCollection";

export default async function Home() {
  let movies: Movie[] = [];
  let movieLoadError = false;

  // Retrieve the signed-in member.

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const hidden=await getHiddenFeatures(user);
  if(user)return <MemberHome userId={user.id} hidden={hidden} welcome={normalizeWelcome(user.user_metadata?.[welcomeKey])}/>;

  // Retrieve the movie collection.

  try {
    movies = (await getMovies()) as Movie[];
  } catch (error) {
    console.error(
      "Unable to load the movie collection:",
      error
    );

    movieLoadError = true;
  }

  let library:Awaited<ReturnType<typeof loadLibrary>>=[];let rankingFailed=false;
  try{library=await loadLibrary();}catch{rankingFailed=true;}
  const ranked=topCommunity(library,10);
  const recent=library.filter(m=>m.created_at&&Number.isFinite(Date.parse(m.created_at))).sort((a,b)=>Date.parse(b.created_at!)-Date.parse(a.created_at!)||a.title.localeCompare(b.title)).slice(0,6);
  // Rotate through existing films every week; not a fabricated trending claim.
  const featurePool=[...movies].sort((a,b)=>a.id.localeCompare(b.id));
  const {data:featureSetting}=await supabase.from("omh_featured_film").select("movie_id").eq("singleton",true).maybeSingle();
  const pinned=featurePool.find(m=>m.id===featureSetting?.movie_id);
  const featured=pinned??(featurePool.length?featurePool[Math.floor(Date.now()/604800000)%featurePool.length]:null);
  return (
    <>
      <main className="omh-home-page" data-home-audience="guest">
        <section className="omh-hero" id="home">
          <div className="container omh-hero-inner"><div><div className="eyebrow">A home for cinema lovers</div>
            <h1>Great movies.<br/>Timeless stories.</h1>
            <p>Rediscover the golden age of cinema. Explore our curated collection of films primarily released before 1970, learn what makes a great movie, and share the experience with people you love.</p>
            <div className="omh-hero-actions"><Link href="/movies" className="button-primary">Explore the collection</Link><Link href="/login#auth-register" className="omh-outline-button">Join free</Link><Link href="/about" className="omh-outline-button">Why we exist</Link></div>
          </div>{featured&&<Link className="omh-featured" href={"/movies/"+featured.id}><div className="movie-poster">{featured.poster_url?<CatalogImage src={featured.poster_url} alt={featured.title+" poster"}/>:<div className="poster-placeholder"><strong>{featured.title}</strong></div>}</div><div><div className="eyebrow">Featured film · {pinned?"editor’s selection":"weekly selection"}</div><h2>{featured.title}</h2><p>{featured.release_year} · {[featured.genre_1,featured.genre_2].filter(Boolean).join(" / ")}</p><span>Discover the film →</span></div></Link>}</div>
        </section>
        <section className="section omh-public-benefits"><div className="container"><div className="eyebrow">A richer way to watch</div><h2>Make cinema your own</h2><div className="omh-home-card-grid">{[["Discover timeless films","Browse by title, decade and genre. Explore film history and the artists behind each movie.","/movies","Explore movies"],["Rate with purpose","Use our six-category rating rubric to explore storytelling, acting, direction, writing and more.","/education","Learn the rubric"],["Build your movie house","Keep a watchlist, track the movies and editions you own, and discover what to watch next.","/login?next=%2Fmy-movie-house","Create your free account"],["Share the experience","Connect with friends, create family groups, plan movie nights and vote for Movie of the Month.","/community","Explore the community"]].map(([title,description,href,label])=><article className="account-card" key={title}><h3>{title}</h3><p>{description}</p><Link href={href} className="button-secondary">{label} →</Link></article>)}</div><p className="omh-section-note">Free membership. Explore the public catalog without signing in.</p></div></section>
        {!hidden.includes("discover")&&<section className="section omh-rankings"><div className="container"><div className="omh-section-heading"><div><div className="eyebrow">Rated by our community</div><h2>Community Top 10</h2></div><Link href="/rankings" className="button-secondary">Global Top 100 →</Link></div><p className="omh-section-note">Rankings include films with at least three ratings from members who explicitly choose Public rating sharing. More films will qualify as the community grows.</p>{rankingFailed?<p role="alert">Community rankings are temporarily unavailable.</p>:<RankedFilms films={ranked} ranked/>}</div></section>}
        <section className="section"><div className="container"><div className="eyebrow">New to the collection</div><h2>Recently Added Movies</h2>{rankingFailed?<p role="alert">Recent additions temporarily unavailable.</p>:recent.length?<RankedFilms films={recent}/>:<p className="omh-section-note">Newly cataloged films will appear here as they are added.</p>}</div></section>
        <section className="omh-discovery"><div className="container"><h2>Explore cinema</h2><div className="omh-link-grid">{[["Movies & genres","/movies"],["Seasonal collections","/collections"],["Compare movies","/compare"],["Pick my movie","/random"],["Cinema people","/people"],["Film history","/timeline"],["Awards & recognition","/awards"],["Trivia Battle","/trivia"],["Film education","/education"]].filter(([,href])=>featureVisible(href,hidden)).map(([label,href])=><Link key={label} href={href}>{label} →</Link>)}</div></div></section>
        <section className="section" id="movies"><div className="container"><div className="section-heading"><div className="eyebrow">The Collection</div><h2>Discover Classic Cinema</h2><p>Browse the complete movie catalog, search by title, and filter by genre, decade or ratings.</p>{!movieLoadError&&<p className="collection-count">{movies.length} {movies.length===1?"film":"films"} in the collection</p>}<Link href="/movies" className="button-primary">Browse all movies →</Link><span id="movie-search" aria-hidden="true"/></div></div></section>

        {!hidden.includes("history")&&<><section className="section" id="people">
          <div className="container">
            <div className="section-heading">
              <div className="eyebrow">
                Behind the Magic
              </div>

              <h2>Meet the Legends</h2>

              <p>
                Discover the actors, directors,
                writers, and artists who brought
                classic cinema to life.
              </p>
              <a href="/people" className="button-primary" style={{marginTop:16}}>Explore People of Cinema</a>
            </div>
          </div>
        </section>

        <section
          className="hero"
          id="timeline"
          style={{ background: "#792f3b" }}
        >
          <div className="eyebrow">
            A Journey Through Time
          </div>

          <h2>Explore Cinema History</h2>

          <p>
            Travel through the decades and discover
            how movies evolved from the silent era
            to the golden age and beyond.
          </p>

          <a
            href="/timeline"
            className="omh-outline-button"
          >
            Explore the Cinema Timeline
          </a>
        </section></>}

        {!hidden.includes("community")&&<section className="section" id="community">
          <div className="container">
            <div className="section-heading">
              <div className="eyebrow">
                More Than a Movie Database
              </div>

              <h2>A House for Movie Lovers</h2>

              <p>
                Share your opinions, rate your
                favorite films, discover new classics,
                and connect with a community that
                loves the history of cinema.
              </p>
              {!hidden.includes("activities")&&<a href="/trivia" className="button-primary" style={{marginTop:16}}>Play Trivia Battle</a>}
            </div>
          </div>
        </section>}
      </main>

      <footer className="site-footer">
        <div className="logo">
          OUR <span>MOVIE</span> HOUSE
        </div>

        <p style={{ marginTop: "12px" }}>
          Celebrating the history, artistry,
          and timeless magic of cinema.
        </p>

        <p style={{ marginTop: "20px" }}>
          © {new Date().getFullYear()} Our Movie House · <Link href="/about">About &amp; data credits</Link>
        </p>
      </footer>
    </>
  );
}
