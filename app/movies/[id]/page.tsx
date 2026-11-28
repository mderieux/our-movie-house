import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getMovieById,
  getMovieCast,
  getMovieRatingSummary,
} from "../../lib/movies";
import { createClient } from "../../lib/supabase/server";
import { addToWatchlist, removeFromWatchlist } from "../../watchlist/actions";
import { addToFamilyWatchlist, removeFromFamilyWatchlist } from "../../families/actions";
import RatingForm from "./RatingForm";
import { saveRating } from "./actions";

type MoviePageProps = {
  params: Promise<{ id: string }>;
};

export default async function MoviePage({ params }: MoviePageProps) {
  const { id } = await params;
  const movie = await getMovieById(id);

  if (!movie) {
    notFound();
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [credits, ratingSummary] = await Promise.all([
    getMovieCast(movie.movie_id),
    getMovieRatingSummary(movie.id),
  ]);

  let isInWatchlist = false;
  let familyGroups: { id: string; name: string }[] = [];
  let savedFamilyGroupIds = new Set<string>();
  if (user) {
    const { data: savedItem } = await supabase
      .from("watchlist_items")
      .select("id")
      .eq("user_id", user.id)
      .eq("movie_id", movie.id)
      .maybeSingle();
    isInWatchlist = Boolean(savedItem);

    const { data: memberships } = await supabase
      .from("family_group_members")
      .select("group_id, family_group:family_groups!family_group_members_group_id_fkey(id, name)")
      .eq("user_id", user.id);

    familyGroups = (memberships ?? []).flatMap((membership: any) => {
      const group = Array.isArray(membership.family_group)
        ? membership.family_group[0]
        : membership.family_group;
      return group ? [{ id: group.id, name: group.name }] : [];
    });

    const { data: familyItems } = await supabase
      .from("family_group_watchlist_items")
      .select("group_id")
      .eq("movie_id", movie.id);
    savedFamilyGroupIds = new Set((familyItems ?? []).map((item: { group_id: string }) => item.group_id));
  }

  const genres = [movie.genre_1, movie.genre_2].filter(Boolean).join(" / ");

  return (
    <main className="movie-detail-page">
      <div className="container">
        <Link href="/#movies" className="back-link">
          ← Back to the movie collection
        </Link>

        <section className="movie-detail">
          <div className="movie-detail-poster">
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

          <div className="movie-detail-info">
            <div className="eyebrow">From the Our Movie House collection</div>
            <h1>{movie.title}</h1>
            <p className="movie-detail-year">
              {movie.release_year ?? "Release year unknown"}
              {movie.runtime_minutes ? ` · ${movie.runtime_minutes} minutes` : ""}
              {movie.film_type_color_b_w ? ` · ${movie.film_type_color_b_w}` : ""}
            </p>

            {genres && <p className="movie-detail-genres">{genres}</p>}

            <div className="movie-detail-rating">
              <div>
                <span className="detail-label">IMDb</span>
                <strong>{movie.imdb_rating ?? "Not listed"}</strong>
              </div>
              <div>
                <span className="detail-label">Community rating</span>
                <strong>
                  {ratingSummary.average === null
                    ? "Not rated yet"
                    : `${ratingSummary.average} / 10`}
                </strong>
                <small>
                  {ratingSummary.count} {ratingSummary.count === 1 ? "rating" : "ratings"}
                </small>
              </div>
            </div>


            <div className="movie-watchlist-control">
              {user ? (
                isInWatchlist ? (
                  <form action={removeFromWatchlist}>
                    <input type="hidden" name="movieId" value={movie.id} />
                    <button type="submit" className="button-secondary">✓ Saved to My Watchlist — Remove</button>
                  </form>
                ) : (
                  <form action={addToWatchlist}>
                    <input type="hidden" name="movieId" value={movie.id} />
                    <button type="submit" className="button-primary">＋ Add to My Watchlist</button>
                  </form>
                )
              ) : (
                <Link href="/login" className="button-primary">Sign in to add to your watchlist</Link>
              )}
            </div>

            {user && (
              <section className="family-movie-control">
                <h2>Add to a Family Watchlist</h2>
                {familyGroups.length === 0 ? (
                  <p><Link href="/families">Create a family group</Link> to start a shared movie list.</p>
                ) : (
                  <div className="family-movie-actions">
                    {familyGroups.map((group) => (
                      <div className="family-movie-action" key={group.id}>
                        <span>{group.name}</span>
                        {savedFamilyGroupIds.has(group.id) ? (
                          <form action={removeFromFamilyWatchlist}>
                            <input type="hidden" name="groupId" value={group.id} />
                            <input type="hidden" name="movieId" value={movie.id} />
                            <button type="submit" className="button-secondary">Saved — Remove</button>
                          </form>
                        ) : (
                          <form action={addToFamilyWatchlist}>
                            <input type="hidden" name="groupId" value={group.id} />
                            <input type="hidden" name="movieId" value={movie.id} />
                            <button type="submit" className="button-primary">＋ Add</button>
                          </form>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {movie.synopsis && (
              <div className="detail-section">
                <h2>About the Film</h2>
                <p className="detail-prose">{movie.synopsis}</p>
              </div>
            )}

            {(movie.setting || movie.major_themes || movie.central_message) && (
              <div className="detail-section">
                <h2>Inside the Story</h2>
                {movie.setting && <p><strong>Setting:</strong> {movie.setting}</p>}
                {movie.major_themes && <p><strong>Major themes:</strong> {movie.major_themes}</p>}
                {movie.central_message && <p><strong>Central message:</strong> {movie.central_message}</p>}
              </div>
            )}

            {(movie.production_studio || movie.mpaa_rating) && (
              <div className="detail-section">
                <h2>Production</h2>
                {movie.production_studio && <p><strong>Studio:</strong> {movie.production_studio}</p>}
                {movie.mpaa_rating && <p><strong>MPAA rating:</strong> {movie.mpaa_rating}</p>}
              </div>
            )}

            {movie.directors_intent && (
              <div className="detail-section">
                <h2>Director's Intent</h2>
                <p className="detail-prose">{movie.directors_intent}</p>
              </div>
            )}

            {movie.three_interesting_facts && (
              <div className="detail-section">
                <h2>Interesting Facts</h2>
                <p className="detail-prose">{movie.three_interesting_facts}</p>
              </div>
            )}
          </div>
        </section>

        <section className="detail-section cast-section">
          <div className="eyebrow">The People Behind the Picture</div>
          <h2>Cast &amp; Crew</h2>
          {credits.length === 0 ? (
            <p className="detail-muted">Cast and crew information will appear here as it is added to the collection.</p>
          ) : (
            <div className="credits-grid">
              {credits.map((credit, index) => {
                const person = credit.people?.[0] ?? null;
                return (
                  <article className="credit-card" key={`${credit.credit_type}-${person?.name ?? index}-${index}`}>
                    <div className="credit-person-name">{person?.name ?? "Unknown person"}</div>
                    <div className="credit-role">{credit.credit_type}</div>
                    {credit.role_importance && <div className="credit-detail">{credit.role_importance}</div>}
                    {credit.character_name && <div className="credit-detail">as {credit.character_name}</div>}
                    {person?.birth_year && (
                      <div className="credit-years">
                        {person.birth_year}{person.death_year ? `–${person.death_year}` : ""}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
