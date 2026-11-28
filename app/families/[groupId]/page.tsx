import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import { removeFromFamilyWatchlist } from "../actions";

type FamilyPageProps = {
  params: Promise<{ groupId: string }>;
  searchParams: Promise<{ error?: string }>;
};

type Movie = {
  id: string;
  title: string;
  release_year: number | null;
  poster_url: string | null;
};

type Item = {
  id: string;
  created_at: string;
  movie: Movie | null;
};

export default async function FamilyWatchlistPage({ params, searchParams }: FamilyPageProps) {
  const { groupId } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: group, error: groupError } = await supabase
    .from("family_groups")
    .select("id, name, visibility")
    .eq("id", groupId)
    .maybeSingle();

  if (groupError || !group) notFound();

  const { data: membership } = await supabase
    .from("family_group_members")
    .select("id")
    .eq("group_id", groupId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) redirect("/families");

  const { data, error } = await supabase
    .from("family_group_watchlist_items")
    .select("id, created_at, movie:movies!family_group_watchlist_items_movie_id_fkey(id, title, release_year, poster_url)")
    .eq("group_id", groupId)
    .order("created_at", { ascending: false });

  const items = (data ?? []) as unknown as Item[];

  return (
    <main className="account-page">
      <div className="account-shell">
        <Link href="/families" className="back-link">← Back to My Family Groups</Link>
        <div className="eyebrow">{group.visibility} family group</div>
        <h1>{group.name}</h1>
        <p className="account-intro">
          This is your group's shared movie list. Everyone in the group can add movies and remove movies from it.
        </p>

        {query.error && <p className="account-alert account-error" role="alert">{query.error}</p>}
        {error && <p className="account-alert account-error" role="alert">We couldn't load this shared watchlist. Please try again.</p>}

        {items.length === 0 && !error ? (
          <section className="account-card watchlist-empty">
            <h2>Your shared watchlist is ready.</h2>
            <p>Open any movie in the library and add it to this group's list.</p>
            <Link href="/#movies" className="button-primary">Explore the Movie Library</Link>
          </section>
        ) : (
          <div className="watchlist-grid">
            {items.map((item) => {
              const movie = item.movie;
              if (!movie) return null;
              return (
                <article className="watchlist-card" key={item.id}>
                  <Link href={`/movies/${movie.id}`} className="watchlist-poster-link">
                    <div className="watchlist-poster">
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
                  </Link>
                  <div className="watchlist-card-content">
                    <h2><Link href={`/movies/${movie.id}`}>{movie.title}</Link></h2>
                    <p>{movie.release_year ?? "Year unknown"}</p>
                    <form action={removeFromFamilyWatchlist}>
                      <input type="hidden" name="groupId" value={groupId} />
                      <input type="hidden" name="movieId" value={movie.id} />
                      <button type="submit" className="button-secondary watchlist-remove">Remove from Shared List</button>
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
