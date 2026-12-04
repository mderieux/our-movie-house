import Link from "next/link";
import CatalogImage from "../components/catalog-image";
import PendingSubmit from "../components/pending-submit";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";
import {featureVisible} from "../lib/feature-preferences";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import { removeFromWatchlist } from "./actions";

type Movie = {
  id: string;
  title: string;
  release_year: number | null;
  poster_url: string | null;
};

type WatchlistItem = {
  id: string;
  created_at: string;
  movie: Movie | null;
};

type WatchlistPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function WatchlistPage({ searchParams }: WatchlistPageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const hidden=await getHiddenFeatures(user);
  const { data, error } = await supabase
    .from("watchlist_items")
    .select("id, created_at, movie:movies!watchlist_items_movie_id_fkey(id, title, release_year, poster_url)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const items = (data ?? []) as unknown as WatchlistItem[];

  return (
    <main className="account-page omh-watchlist-page">
      <div className="account-shell">
        <Link href="/" className="back-link">← Back to Our Movie House</Link>
        <div className="eyebrow">Your personal collection</div>
        <h1 className="omh-page-title">My Watchlist</h1>
        <p className="account-intro">
          Keep track of the movies you want to watch. Only you can see and manage this list.
        </p>

        <div className="omh-link-grid" aria-label="Watchlist tools"><Link href="/movies">Browse movies</Link><Link href="/random?source=watchlist">Pick a movie from your watchlist →</Link><Link href="/my-movie-house/library#diary">My viewing diary</Link><Link href="/my-movie-house/collection">My Movie Library</Link></div>
        {params.error && (
          <p className="account-alert account-error" role="alert">{params.error}</p>
        )}
        {error && (
          <p className="account-alert account-error" role="alert">
            We couldn't load your watchlist. Please try again.
          </p>
        )}

        {items.length === 0 && !error ? (
          <section className="account-card watchlist-empty">
            <h2>Your watchlist is waiting for its first movie.</h2>
            <p>Browse the collection and add films you want to watch later.</p>
            <Link href="/movies" className="button-primary">Explore the Movie Catalog</Link>
          </section>
        ) : (
          <div className="watchlist-grid" aria-label="Saved movies">
            {items.map((item) => {
              const movie = item.movie;
              if (!movie) return null;

              return (
                <article className="watchlist-card" key={item.id}>
                  <Link href={`/movies/${movie.id}`} className="watchlist-poster-link">
                    <div className="watchlist-poster">
                      {movie.poster_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <CatalogImage thumbnailWidth={500} src={movie.poster_url} alt={`${movie.title} poster`} loading="lazy" decoding="async" />
                      ) : (
                        <div className="poster-placeholder">
                          <span>OUR MOVIE HOUSE</span>
                          <strong>{movie.title}</strong>
                          {movie.release_year && <small>{movie.release_year}</small>}
                        </div>
                      )}
                    </div>
                  </Link>
                  <div className="watchlist-card-content">
                    <h2><Link href={`/movies/${movie.id}`}>{movie.title}</Link></h2>
                    <p>{movie.release_year ?? "Year unknown"}</p>
                    <p><a className="button-secondary" href={"https://www.justwatch.com/us/search?q="+encodeURIComponent(movie.title)} target="_blank" rel="noopener noreferrer">Check where to watch ↗</a></p>
                    <details className="omh-film-next-details"><summary>More movie actions</summary><div className="omh-link-grid"><Link href={"/movies/"+movie.id+"#personal-rating"}>Rate this film →</Link><Link href={"/my-movie-house/collection?mode=check&film="+movie.id+"#ownership-results"}>Check ownership →</Link>{featureVisible("/my-movie-house/library",hidden)&&<Link href={"/my-movie-house/library?movie="+movie.id+"#diary"}>Log a viewing →</Link>}{featureVisible("/events",hidden)&&<Link href={"/events?movie="+movie.id+"#event-plan"}>Plan a movie night →</Link>}</div></details>
                    <form action={removeFromWatchlist}>
                      <input type="hidden" name="movieId" value={movie.id} />
                      <PendingSubmit className="button-secondary watchlist-remove" pendingLabel="Removing…">Remove</PendingSubmit>
                    </form>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
