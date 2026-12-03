import { publicMetadata } from "../lib/seo";
import { loadAwards, type Award } from "../lib/awards";
import {getCachedPublicMovies as getMovies} from "../lib/public-catalog-cache";
import {createClient,getRenderUser} from "../lib/supabase/server";
import MovieCollection, { type Movie } from "../MovieCollection";
import Link from "next/link";

export const metadata = publicMetadata("Movies", "Browse the complete classic movie catalog by title, decade, genre, awards and ratings.", "/movies");

export default async function MoviesPage() {
  let movies: Movie[] = [];
  let movieLoadError = false;
  let personalRatingLoadError = false;

  const personalRatings: Record<string, number> = {};

  // Retrieve the signed-in member.

  const supabase = await createClient();

  const movieRequest = getMovies().catch(error => {
    console.error("Unable to load the movie collection:", error);
    movieLoadError = true;
    return [];
  });
  const awardRequest = loadAwards();
  const {
    data: { user },
  } = await getRenderUser();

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

  const [movieData,{awards,failed:awardError}]=await Promise.all([movieRequest,awardRequest]);
  movies=movieData as Movie[];
  const awardsByMovie:Record<string,Pick<Award,"organization"|"event_year"|"category"|"result">[]>={};
  for(const a of awards)(awardsByMovie[a.movie_id]??=[]).push({organization:a.organization,event_year:a.event_year,category:a.category,result:a.result});
  return (
    <main className="omh-movies-page">
      <div className="container" style={{paddingTop:24}}><Link href="/">← Home</Link></div>
        <section className="section" id="movies">
          <div className="container">
            <div className="section-heading">
              <div className="eyebrow">
                The Collection
              </div>

              <h1>Movies</h1>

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

    </main>
  );
}
