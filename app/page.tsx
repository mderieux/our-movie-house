import Link from "next/link";
import { getMovies } from "./lib/movies";

type Movie = {
  id: string;
  title: string;
  release_year: number | null;
  poster_url: string | null;
  genre_1: string | null;
  genre_2: string | null;
  imdb_rating: number | null;
  runtime_minutes: number | null;
};

export default async function Home() {
  let movies: Movie[] = [];
  let movieLoadError = false;

  try {
    movies = (await getMovies()) as Movie[];
  } catch (error) {
    console.error("Unable to load the movie collection:", error);
    movieLoadError = true;
  }

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <a href="/" className="logo">
            OUR <span>MOVIE</span> HOUSE
          </a>

          <nav className="main-nav">
            <a href="#home">Home</a>
            <a href="#movies">Movies</a>
            <a href="#people">People</a>
            <a href="#timeline">Timeline</a>
            <a href="#community">Community</a>
            <a href="/watchlist">My Watchlist</a>
            <a href="/login">Sign In / Join</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="eyebrow">Celebrating the Golden Age of Cinema</div>
          <h1>
            Great Movies.
            <br />
            Timeless Stories.
          </h1>
          <p>
            Discover the films that shaped cinema. Explore legendary performers,
            uncover fascinating movie history, and share your love of classic
            film with others.
          </p>
          <a href="#movies" className="button-primary">
            Explore the Movie Library
          </a>
        </section>

        <section className="section" id="movies">
          <div className="container">
            <div className="section-heading">
              <div className="eyebrow">The Collection</div>
              <h2>Discover Classic Cinema</h2>
              <p>
                Revisit unforgettable stories and the films that continue to
                inspire generations.
              </p>
              {!movieLoadError && (
                <p className="collection-count">
                  {movies.length} {movies.length === 1 ? "film" : "films"} in the collection
                </p>
              )}
            </div>

            {movieLoadError ? (
              <div className="collection-message" role="alert">
                <h3>We couldn't load the movie collection.</h3>
                <p>Please check the Supabase connection and try again.</p>
              </div>
            ) : movies.length === 0 ? (
              <div className="collection-message">
                <h3>Your collection is ready for its first film.</h3>
                <p>Movies added to the database will appear here.</p>
              </div>
            ) : (
              <div className="movie-grid">
                {movies.map((movie) => {
                  const genres = [movie.genre_1, movie.genre_2]
                    .filter(Boolean)
                    .join(" / ");

                  return (
                    <Link href={`/movies/${movie.id}`} className="movie-card" key={movie.id} aria-label={`View ${movie.title}`} >
                      <div className="movie-poster">
                        {movie.poster_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={movie.poster_url} alt={`${movie.title} poster`} />
                        ) : (
                          <div className="poster-placeholder">
                            <span>OUR MOVIE HOUSE</span>
                            <strong>{movie.title}</strong>
                            {movie.release_year && <small>{movie.release_year}</small>}
                          </div>
                        )}
                      </div>
                      <div className="movie-card-content">
                        <h3>{movie.title}</h3>
                        <p>{movie.release_year ?? "Year unknown"}</p>
                        {genres && <p>{genres}</p>}
                        {movie.imdb_rating != null && (
                          <p className="movie-rating">IMDb {movie.imdb_rating}</p>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="section" id="people">
          <div className="container">
            <div className="section-heading">
              <div className="eyebrow">Behind the Magic</div>
              <h2>Meet the Legends</h2>
              <p>
                Discover the actors, directors, writers, and artists who brought
                classic cinema to life.
              </p>
            </div>
          </div>
        </section>

        <section className="hero" id="timeline" style={{ background: "#792f3b" }}>
          <div className="eyebrow">A Journey Through Time</div>
          <h1>Explore Cinema History</h1>
          <p>
            Travel through the decades and discover how movies evolved from the
            silent era to the golden age and beyond.
          </p>
          <a href="#movies" className="button-primary">
            Explore the Collection
          </a>
        </section>

        <section className="section" id="community">
          <div className="container">
            <div className="section-heading">
              <div className="eyebrow">More Than a Movie Database</div>
              <h2>A House for Movie Lovers</h2>
              <p>
                Share your opinions, rate your favorite films, discover new
                classics, and connect with a community that loves the history of
                cinema.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="logo">
          OUR <span>MOVIE</span> HOUSE
        </div>
        <p style={{ marginTop: "12px" }}>
          Celebrating the history, artistry, and timeless magic of cinema.
        </p>
        <p style={{ marginTop: "20px" }}>
          © {new Date().getFullYear()} Our Movie House
        </p>
      </footer>
    </>
  );
}
