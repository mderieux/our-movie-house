
import {loadAwards,type Award} from "./lib/awards";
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

  const {awards,failed:awardError}=await loadAwards();
  const awardsByMovie:Record<string,Pick<Award,"organization"|"event_year"|"category"|"result">[]>={};
  for(const a of awards)(awardsByMovie[a.movie_id]??=[]).push({organization:a.organization,event_year:a.event_year,category:a.category,result:a.result});
  return (
    <>
      <main>
        <section className="hero" id="home">
          <div className="eyebrow">
            Celebrating the Golden Age of Cinema
          </div>

          <h1>
            Great Movies.
            <br />
            Timeless Stories.
          </h1>

          <p>
            Discover the films that shaped cinema.
            Explore legendary performers,
            uncover fascinating movie history,
            and share your love of classic
            film with others.
          </p>

          <a
            href="#movies"
            className="button-primary"
          >
            Explore the Movie Library
          </a>
        </section>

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

        <section className="section" id="people">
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

          <h1>Explore Cinema History</h1>

          <p>
            Travel through the decades and discover
            how movies evolved from the silent era
            to the golden age and beyond.
          </p>

          <a
            href="#movies"
            className="button-primary"
          >
            Explore the Collection
          </a>
        </section>

        <section className="section" id="community">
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
              <a href="/trivia" className="button-primary" style={{marginTop:16}}>Play Trivia Battle</a>
            </div>
          </div>
        </section>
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
          © {new Date().getFullYear()} Our Movie House
        </p>
      </footer>
    </>
  );
}
