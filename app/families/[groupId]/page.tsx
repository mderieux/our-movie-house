import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import { createFamilyInvitation, removeFromFamilyWatchlist, revokeFamilyInvitation } from "../actions";

type FamilyPageProps = {
  params: Promise<{ groupId: string }>;
  searchParams: Promise<{ error?: string; message?: string; inviteUrl?: string }>;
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
    .select("id, role")
    .eq("group_id", groupId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) redirect("/families");

  const { data, error } = await supabase
    .from("family_group_watchlist_items")
    .select("id, created_at, movie:movies!family_group_watchlist_items_movie_id_fkey(id, title, release_year, poster_url)")
    .eq("group_id", groupId)
    .order("created_at", { ascending: false });

  const { data: groupMembers, error: membersError } = await supabase
    .from("family_group_members").select("user_id").eq("group_id", groupId);
  const memberIds = (groupMembers ?? []).map(m => m.user_id);
  let familyRatingError = Boolean(membersError) || !memberIds.includes(user.id);
  type FamilyFilm = { id: string; title: string; year: number | null; total: number; count: number };
  const familyFilms = new Map<string, FamilyFilm>();
  if (!familyRatingError) {
    for (let start = 0; start < memberIds.length; start += 100) {
      for (let offset = 0; ; offset += 500) {
        const { data: rows, error: ratingsError } = await supabase.from("ratings")
          .select("movie_id, score, movie:movies!ratings_movie_id_fkey(title, release_year)")
          .in("user_id", memberIds.slice(start, start + 100))
          .order("movie_id").order("user_id").range(offset, offset + 499);
        if (ratingsError) { familyRatingError = true; break; }
        for (const row of rows ?? []) {
          if (row.score == null || !Number.isFinite(Number(row.score))) continue;
          const movie = Array.isArray(row.movie) ? row.movie[0] : row.movie;
          if (!movie) continue;
          const film = familyFilms.get(row.movie_id) ?? { id: row.movie_id, title: movie.title, year: movie.release_year, total: 0, count: 0 };
          film.total += Number(row.score);
          film.count += 1;
          familyFilms.set(row.movie_id, film);
        }
        if (!rows || rows.length < 500) break;
      }
      if (familyRatingError) break;
    }
  }
  const rankedFilms = [...familyFilms.values()].sort((a, b) => b.total / b.count - a.total / a.count || b.count - a.count || a.title.localeCompare(b.title));

  const items = (data ?? []) as unknown as Item[];
  const canManageInvites = ["owner", "admin"].includes(membership.role);
  let invitations: any[] = [];

  if (canManageInvites) {
    const { data: inviteRows } = await supabase
      .from("family_group_invitations")
      .select("id, invited_email, created_at, expires_at, accepted_at, revoked_at")
      .eq("group_id", groupId)
      .order("created_at", { ascending: false })
      .limit(25);
    invitations = inviteRows ?? [];
  }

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
        {query.message && <p className="account-alert account-success" role="status">{query.message}</p>}
        {query.inviteUrl && (
          <section className="account-card invite-link-card">
            <h2>Invitation link created</h2>
            <p>Share this link with the invited person. It expires in seven days and only works for the email address entered.</p>
            <p className="invite-link-value"><a href={query.inviteUrl}>{query.inviteUrl}</a></p>
          </section>
        )}

        {canManageInvites && (
          <section className="account-card family-invite-card">
            <h2>Invite someone to this group</h2>
            <p>Enter the email address they use for their Our Movie House account. You can share the generated invitation link with them.</p>
            <form action={createFamilyInvitation} className="account-form">
              <input type="hidden" name="groupId" value={groupId} />
              <label htmlFor="inviteEmail">Their email address</label>
              <input id="inviteEmail" name="email" type="email" required placeholder="friend@example.com" />
              <button className="button-primary account-submit" type="submit">Create Invitation Link</button>
            </form>
            {invitations.length > 0 && (
              <div className="family-invitation-list">
                <h3>Recent invitations</h3>
                {invitations.map((invite) => (
                  <div className="family-invitation-row" key={invite.id}>
                    <div>
                      <strong>{invite.invited_email}</strong>
                      <small>
                        {invite.accepted_at ? "Accepted" : invite.revoked_at ? "Revoked" : new Date(invite.expires_at) < new Date() ? "Expired" : "Pending"}
                      </small>
                    </div>
                    {!invite.accepted_at && !invite.revoked_at && new Date(invite.expires_at) > new Date() && (
                      <form action={revokeFamilyInvitation}>
                        <input type="hidden" name="groupId" value={groupId} />
                        <input type="hidden" name="invitationId" value={invite.id} />
                        <button type="submit" className="button-secondary">Revoke</button>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <section className="account-card" style={{ marginBottom: 32 }}>
          <h2>Family Movie Ratings</h2>
          <p>Movies rated by current members of this group, ranked by average saved score. Unrated members are not included in the average.</p>
          {familyRatingError ? <p role="alert">Family ratings could not be loaded. Please refresh.</p> : rankedFilms.length === 0 ? <p>No family members have rated a movie yet.</p> : (
            <>
              <p>{memberIds.length} members · {rankedFilms.length} movies rated</p>
              {rankedFilms.slice(0, 5).map(film => (
                <Link key={film.id} href={"/movies/" + film.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, padding: "12px 0", borderTop: "1px solid var(--border)" }}>
                  <span><strong>{film.title}</strong> {film.year ?? ""}<br /><small>{film.count} of {memberIds.length} members rated</small></span>
                  <strong style={{ color: "var(--burgundy)" }}>{(film.total / film.count).toFixed(3)}</strong>
                </Link>
              ))}
              {rankedFilms.length > 5 && <details style={{ marginTop: 16 }}><summary style={{ cursor: "pointer", fontWeight: 700 }}>View all {rankedFilms.length} rated movies</summary>
                {rankedFilms.map(film => (
                  <Link key={film.id} href={"/movies/" + film.id} style={{ display: "flex", justifyContent: "space-between", gap: 16, padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                    <span>{film.title} {film.year ?? ""} · {film.count} rated</span><strong style={{ color: "var(--burgundy)" }}>{(film.total / film.count).toFixed(3)}</strong>
                  </Link>
                ))}
              </details>}
            </>
          )}
        </section>
        <h2 style={{ marginBottom: 18 }}>Shared Watchlist</h2>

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
