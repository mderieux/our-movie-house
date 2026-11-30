import CatalogImage from "./components/catalog-image";
import {publicMetadata} from "./lib/seo";
export const metadata=publicMetadata("Discover Great Movies","Explore classic and modern films, cinema history, community ratings, and curated movie collections.","/");

import {loadAwards,type Award} from "./lib/awards";
import Link from "next/link";
import {getHiddenFeatures} from "./lib/feature-preferences-server";
import {featureVisible} from "./lib/feature-preferences";
import {loadLibrary,topCommunity} from "./lib/library";
import RankedFilms from "./components/ranked-films";
import { getMovies } from "./lib/movies";
import { createClient } from "./lib/supabase/server";
import MovieCollection, {
  type Movie,
} from "./MovieCollection";

export default async function Home() {
  let movies: Movie[] = [];
  let movieLoadError = false;
  let personalRatingLoadError = false;

  const personalRatings: Record<string, number> = {};

  // Retrieve the signed-in member.

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const hidden=await getHiddenFeatures(user?.id);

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

  // Retrieve the signed-in member's saved ratings.
  // Use the stored score so historical ratings are preserved.

  if (user) {
    const pageSize = 500;

    for (let offset = 0; ; offset += pageSize) {
      const { data: ratings, error } = await supabase
        .from("ratings")
        .select("movie_id, score")
        .eq("user_id", user.id)
        .order("movie_id", { ascending: true })
        .range(offset, offset + pageSize - 1);

      if (error) {
        console.error(
          "Unable to load personal ratings:",
          error
        );

        personalRatingLoadError = true;
        break;
      }

      for (const rating of ratings ?? []) {
        if (
          rating.score != null &&
          Number.isFinite(Number(rating.score))
        ) {
          personalRatings[rating.movie_id] =
            Number(rating.score);
        }
      }

      if (!ratings || ratings.length < pageSize) {
        break;
      }
    }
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
  const {awards,failed:awardError}=await loadAwards();
  const awardsByMovie:Record<string,Pick<Award,"organization"|"event_year"|"category"|"result">[]>={};
  for(const a of awards)(awardsByMovie[a.movie_id]??=[]).push({organization:a.organization,event_year:a.event_year,category:a.category,result:a.result});
  return (
    <>
      <main className="omh-home-page">
        <section className="omh-mobile-dashboard container"><div className="eyebrow">Your cinema companion</div><h1>{user?"Welcome back":"Discover classic cinema"}</h1><Link className="omh-mobile-search" href="/#movie-search">⌕ Search movies by title, year or genre</Link><div className="omh-mobile-actions">{[["Do I Own It?","Check before buying","/my-movie-house/collection?mode=check","✓"],["My Collection","Movies and formats","/my-movie-house/collection","▤"],["Watchlist","Plan your next film","/watchlist","♡"],["Rate a Movie","Find a film to rate","/#movies","★"],["Movie of the Month","Nominate and vote","/movie-of-the-month","☆"],["Trivia Battle","Test your knowledge","/trivia","?"],["Friends & Groups","Your cinema community","/community","◎"],["My Movie House","Your personal dashboard","/my-movie-house","⌂"]].filter(([, ,href])=>featureVisible(href,hidden)).map(([label,desc,href,icon])=><Link key={label} href={!user&&href.startsWith("/my-movie-house")?"/login?next="+encodeURIComponent(href):href}><span aria-hidden="true">{icon}</span><strong>{label}</strong><small>{desc}</small></Link>)}</div></section>
        <section className="omh-hero" id="home">
          <div className="container omh-hero-inner"><div><div className="eyebrow">A home for cinema lovers</div>
            <h1>Great movies.<br/>Timeless stories.</h1>
            <p>Discover remarkable films, explore cinema history, and share your love of storytelling.</p>
            <div className="omh-hero-actions"><a href="#movies" className="button-primary">Explore the collection</a><Link href={user?"/my-movie-house":"/login"} className="omh-outline-button">{user?"My Movie House":"Join the community"}</Link><Link href="/about" className="omh-outline-button">Why we exist</Link></div>
          </div>{featured&&<Link className="omh-featured" href={"/movies/"+featured.id}><div className="movie-poster">{featured.poster_url?<CatalogImage src={featured.poster_url} alt={featured.title+" poster"}/>:<div className="poster-placeholder"><strong>{featured.title}</strong></div>}</div><div><div className="eyebrow">Featured film · {pinned?"editor’s selection":"weekly selection"}</div><h2>{featured.title}</h2><p>{featured.release_year} · {[featured.genre_1,featured.genre_2].filter(Boolean).join(" / ")}</p><span>Discover the film →</span></div></Link>}</div>
        </section>
        {!hidden.includes("discover")&&<section className="section omh-rankings"><div className="container"><div className="omh-section-heading"><div><div className="eyebrow">Rated by our community</div><h2>Community Top 10</h2></div><Link href="/rankings" className="button-secondary">Global Top 100 →</Link></div><p className="omh-section-note">Rankings include films with at least three member ratings. More films will qualify as the community grows.</p>{rankingFailed?<p role="alert">Community rankings are temporarily unavailable.</p>:<RankedFilms films={ranked} ranked/>}</div></section>}
        <section className="section"><div className="container"><div className="eyebrow">New to the collection</div><h2>Recently Added Movies</h2>{rankingFailed?<p role="alert">Recent additions temporarily unavailable.</p>:recent.length?<RankedFilms films={recent}/>:<p className="omh-section-note">Newly cataloged films will appear here as they are added.</p>}</div></section>
        <section className="omh-discovery"><div className="container"><h2>Explore cinema</h2><div className="omh-link-grid">{[["Movies & genres","/#movies"],["Seasonal collections","/collections"],["Compare movies","/compare"],["Pick my movie","/random"],["Cinema people","/people"],["Film history","/timeline"],["Awards & recognition","/awards"],["Trivia Battle","/trivia"],["Film education","/education"]].filter(([,href])=>featureVisible(href,hidden)).map(([label,href])=><Link key={label} href={href}>{label} →</Link>)}</div></div></section>
        <section className="section" id="movies">
          <div className="container">
            <div className="section-heading">
              <div className="eyebrow">
                The Collection
              </div>

              <h2>Discover Classic Cinema</h2>

              <p>
                Revisit unforgettable stories and
                the films that continue to inspire
                generations.
              </p>

              {!movieLoadError && (
                <p className="collection-count">
                  {movies.length}{" "}
                  {movies.length === 1
                    ? "film"
                    : "films"}{" "}
                  in the collection
                </p>
              )}
            </div>

            {personalRatingLoadError && (
              <p
                className="account-alert account-error"
                role="alert"
              >
                Your personal ratings could not be
                fully loaded. Please refresh the page.
              </p>
            )}

            {movieLoadError ? (
              <div
                className="collection-message"
                role="alert"
              >
                <h3>
                  We couldn't load the movie collection.
                </h3>

                <p>
                  Please check the Supabase connection
                  and try again.
                </p>
              </div>
            ) : movies.length === 0 ? (
              <div className="collection-message">
                <h3>
                  Your collection is ready
                  for its first film.
                </h3>

                <p>
                  Movies added to the database
                  will appear here.
                </p>
              </div>
            ) : (
              <MovieCollection
                movies={movies}
                awardsByMovie={awardError?undefined:awardsByMovie}
                personalRatings={personalRatings}
                isSignedIn={
                  Boolean(user) &&
                  !personalRatingLoadError
                }
              />
            )}
          </div>
        </section>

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
