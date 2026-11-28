
const featuredMovies = [
  {
    title: "Casablanca",
    year: "1942",
    genre: "Romance / Drama",
    initials: "CASABLANCA",
    color: "linear-gradient(145deg, #26394a, #101a24)",
  },
  {
    title: "It's a Wonderful Life",
    year: "1946",
    genre: "Drama / Fantasy",
    initials: "A WONDERFUL LIFE",
    color: "linear-gradient(145deg, #637b83, #243b42)",
  },
  {
    title: "Sunset Boulevard",
    year: "1950",
    genre: "Film Noir / Drama",
    initials: "SUNSET BOULEVARD",
    color: "linear-gradient(145deg, #49313b, #17141c)",
  },
  {
    title: "Singin' in the Rain",
    year: "1952",
    genre: "Musical / Comedy",
    initials: "SINGIN' IN THE RAIN",
    color: "linear-gradient(145deg, #537a91, #243d50)",
  },
];

export default function Home() {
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
          </nav>
        </div>
      </header>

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
            Explore legendary performers, uncover
            fascinating movie history, and share
            your love of classic film with others.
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
                Revisit unforgettable stories and
                the films that continue to inspire
                generations.
              </p>
            </div>

            <div className="movie-grid">
              {featuredMovies.map((movie) => (
                <article
                  className="movie-card"
                  key={movie.title}
                >
                  <div
                    className="movie-poster"
                    style={{
                      background: movie.color,
                      color: "#e8d8ad",
                      padding: "20px",
                      textAlign: "center",
                      fontFamily: "Georgia, serif",
                      fontSize: "22px",
                      letterSpacing: "2px",
                    }}
                  >
                    {movie.initials}
                  </div>

                  <div className="movie-card-content">
                    <h3>{movie.title}</h3>
                    <p>{movie.year}</p>
                    <p>{movie.genre}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="people">
          <div className="container">
            <div className="section-heading">
              <div className="eyebrow">Behind the Magic</div>
              <h2>Meet the Legends</h2>
              <p>
                Discover the actors, directors,
                writers, and artists who brought
                classic cinema to life.
              </p>
            </div>
          </div>
        </section>

        <section
          className="hero"
          id="timeline"
          style={{ background: "#792f3b" }}
        >
          <div className="eyebrow">A Journey Through Time</div>
          <h1>Explore Cinema History</h1>
          <p>
            Travel through the decades and discover
            how movies evolved from the silent era
            to the golden age and beyond.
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
                Share your opinions, rate your favorite
                films, discover new classics, and
                connect with a community that loves
                the history of cinema.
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
          Celebrating the history, artistry, and
          timeless magic of cinema.
        </p>
        <p style={{ marginTop: "20px" }}>
          © {new Date().getFullYear()} Our Movie House
        </p>
      </footer>
    </>
  );
}
