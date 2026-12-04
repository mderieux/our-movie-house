import Link from "next/link";
import { Users, Star, Library, Bookmark, Film, CalendarDays, Clapperboard, UserPlus, Bell } from "lucide-react";
import styles from "./group-dashboard.module.css";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import { sendDirectFamilyInvitation, removeFromFamilyWatchlist, revokeFamilyInvitation, changeFamilyMemberRole, deleteFamilyGroup } from "../actions";

import {featureVisible} from "../../lib/feature-preferences";
import {getHiddenFeatures} from "../../lib/feature-preferences-server";
import CatalogImage from "../../components/catalog-image";
import FamilyRatings, {type FamilyFilm} from "../FamilyRatings";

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
  const hidden=await getHiddenFeatures(user);

  const { data, error } = await supabase
    .from("family_group_watchlist_items")
    .select("id, created_at, movie:movies!family_group_watchlist_items_movie_id_fkey(id, title, release_year, poster_url)")
    .eq("group_id", groupId)
    .order("created_at", { ascending: false });

  const { data: groupMembers, error: membersError } = await supabase
    .from("family_group_members").select("user_id,role").eq("group_id", groupId);
  const memberNames = new Map<string,string>();
  let namesError=false;
  for(let i=0;i<(groupMembers??[]).length;i+=100){const ids=(groupMembers??[]).slice(i,i+100).map(m=>m.user_id);const r=await supabase.from("profiles").select("id,display_name").in("id",ids);if(r.error)namesError=true;else for(const p of r.data??[])memberNames.set(p.id,p.display_name);}
  const members=(groupMembers??[]).map(m=>({id:m.user_id,role:m.role,name:memberNames.get(m.user_id)??"Member"}));
  const memberIds = (groupMembers ?? []).map(m => m.user_id);
  let familyRatingError = Boolean(membersError) || !memberIds.includes(user.id);
  const familyFilms = new Map<string, FamilyFilm>();
  if (!familyRatingError) {
    for (let start = 0; start < memberIds.length; start += 100) {
      for (let offset = 0; ; offset += 500) {
        const { data: rows, error: ratingsError } = await supabase.from("ratings")
          .select("movie_id, user_id, score, movie:movies!ratings_movie_id_fkey(title, release_year)")
          .in("user_id", memberIds.slice(start, start + 100))
          .order("movie_id").order("user_id").range(offset, offset + 499);
        if (ratingsError) { familyRatingError = true; break; }
        for (const row of rows ?? []) {
          if (row.score == null || !Number.isFinite(Number(row.score))) continue;
          const movie = Array.isArray(row.movie) ? row.movie[0] : row.movie;
          if (!movie) continue;
          const film = familyFilms.get(row.movie_id) ?? { id: row.movie_id, title: movie.title, year: movie.release_year, total: 0, count: 0, scores:{} };
          film.total += Number(row.score);
          film.count += 1;
          film.scores[row.user_id]=Number(row.score);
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
      .select("id, invited_email, created_at, expires_at, accepted_at, revoked_at, declined_at")
      .eq("group_id", groupId)
      .order("created_at", { ascending: false })
      .limit(25);
    invitations = inviteRows ?? [];
  }

  return (
    <main className="account-page omh-community-page omh-family-detail">
      <div className="account-shell">
        <Link href="/families" className="back-link">← Back to My Family Groups</Link>
        <div className="eyebrow">{group.visibility} family group</div>
        <h1>{group.name}</h1>
        <p className="account-intro">
          Discover what your family owns, compare shared ratings and choose a film to enjoy together. Your personal collection and ratings remain yours.
        </p>

        <nav className={styles.dashboard} aria-label="Family movie tools">
          <a href="#family-members" className={styles.tile}><Users aria-hidden="true"/><strong>Members</strong><span>Meet your group</span></a>
          <a href="#family-ratings" className={styles.tile}><Star aria-hidden="true"/><strong>Group Ratings</strong><span>Compare movie scores</span></a>
          <Link href={`/families/${groupId}/library`} className={styles.tile}><Library aria-hidden="true"/><strong>Shared Library</strong><span>Discover what your group owns</span></Link>
          <a href="#family-watchlist" className={styles.tile}><Bookmark aria-hidden="true"/><strong>Group Watchlist</strong><span>Choose what to watch together</span></a>
          <Link href={`/families/${groupId}/announcements`} className={styles.tile}><Bell aria-hidden="true"/><strong>Announcements</strong><span>Updates from group leaders</span></Link><Link href={`/families/${groupId}/recommendations`} className={styles.tile}><Film aria-hidden="true"/><strong>Recommend a Movie</strong><span>Share a favorite with your group</span></Link>
          <Link href="/movies" className={styles.tile}><Film aria-hidden="true"/><strong>Discover Movies</strong><span>Find films to share</span></Link>
          {featureVisible("/events",hidden)&&<Link href="/events#event-plan" className={styles.tile}><CalendarDays aria-hidden="true"/><strong>Movie Nights</strong><span>Plan a viewing with friends</span></Link>}
          <Link href="/my-movie-house/collection" className={styles.tile}><Clapperboard aria-hidden="true"/><strong>My Movie Library</strong><span>Manage your personal collection</span></Link>
          <Link href={`/families/${groupId}/notifications`} className={styles.tile}><Bell aria-hidden="true"/><strong>Notification Settings</strong><span>Choose group email preferences</span></Link>
          {canManageInvites&&<a href="#family-invite" className={styles.tile}><UserPlus aria-hidden="true"/><strong>Invite Members</strong><span>Grow your movie community</span></a>}
        </nav>
        {query.error && <p className="account-alert account-error" role="alert">{query.error}</p>}
        {query.message && <p className="account-alert account-success" role="status">{query.message}</p>}
        {query.inviteUrl && (
          <section className="account-card invite-link-card">
            <h2>Invitation link created</h2>
            <p>Share this link with the invited person. It expires in seven days and only works for the email address entered.</p>
            <p className="invite-link-value"><a href={query.inviteUrl}>{query.inviteUrl}</a></p>
          </section>
        )}

        <h2 id="family-watchlist" style={{ marginBottom: 18 }}>Shared Watchlist</h2>

        {items.length === 0 && !error ? (
          <section className="account-card watchlist-empty">
            <h2>Your shared watchlist is ready.</h2>
            <p>Open any movie in the library and add it to this group's list.</p>
            <Link href="/movies" className="button-primary">Explore the Movie Catalog</Link>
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
                        <CatalogImage src={movie.poster_url} thumbnailWidth={500} alt={`${movie.title} poster`} loading="lazy" decoding="async"/>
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
                    <details className="omh-film-next-details"><summary>More movie actions</summary><div className="omh-link-grid"><Link href={"/families/"+groupId+"/library?"+new URLSearchParams({q:movie.title+(movie.release_year?" "+movie.release_year:"")})+"#family-library-results"}>Find shared copies →</Link><Link href={"/movies/"+movie.id+"#personal-rating"}>Rate this film →</Link>{featureVisible("/events",hidden)&&<Link href={"/events?movie="+movie.id+"#event-plan"}>Plan a movie night →</Link>}</div></details>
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
        <FamilyRatings films={rankedFilms} members={members.map(m=>({id:m.id,name:m.name}))} failed={familyRatingError||namesError}/>
        <section id="family-members" className="account-card">
          <h2>Group Members</h2>
          {namesError||membersError?<p role="alert">Members could not be fully loaded.</p>:members.map(m=><div key={m.id} className="omh-list-row"><div><strong>{m.id===user.id?<Link href="/profile">{m.name} (you)</Link>:memberNames.has(m.id)?<Link href={"/members/"+m.id}>{m.name}</Link>:m.name}</strong><p>{m.role==="owner"?"Owner":m.role==="admin"?"Administrator":"Member"}</p></div>{membership.role==="owner"&&m.role!=="owner"&&<details><summary>Manage role</summary><form action={changeFamilyMemberRole} className="account-form"><input type="hidden" name="groupId" value={groupId}/><input type="hidden" name="memberId" value={m.id}/><input type="hidden" name="role" value={m.role==="admin"?"member":"admin"}/><label><input type="checkbox" name="confirm" value="yes" required/> Confirm role change</label><button className="button-secondary">{m.role==="admin"?"Remove admin access":"Make administrator"}</button></form></details>}</div>)}
        </section>
        {canManageInvites && (
          <details id="family-invite" className="account-card family-invite-card">
            <summary style={{cursor:"pointer",fontWeight:700,fontSize:"1.25rem"}}>Invite someone to this group</summary>
            <p>Enter the email address they use for their confirmed Our Movie House account. They can accept or decline in Notifications or My Family Groups.</p>
            <form action={sendDirectFamilyInvitation} className="account-form">
              <input type="hidden" name="groupId" value={groupId} />
              <label htmlFor="inviteEmail">Their email address</label>
              <input id="inviteEmail" name="email" type="email" autoComplete="email" inputMode="email" required placeholder="friend@example.com" />
              <button className="button-primary account-submit" type="submit">Send Invitation</button>
            </form>
            {invitations.length > 0 && (
              <div className="family-invitation-list">
                <h3>Recent invitations</h3>
                {invitations.map((invite) => (
                  <div className="family-invitation-row" key={invite.id}>
                    <div>
                      <strong>{invite.invited_email}</strong>
                      <small>
                        {invite.accepted_at ? "Accepted" : invite.declined_at ? "Declined" : invite.revoked_at ? "Revoked" : new Date(invite.expires_at) < new Date() ? "Expired" : "Pending"}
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
          </details>
        )}

        {membership.role==="owner"&&<details className="account-card omh-secondary-section"><summary>Delete Family Group</summary><p>Permanently removes the group, memberships, shared watchlist and invitations. Members' own movie ratings, accounts and personal watchlists are preserved.</p><form action={deleteFamilyGroup} className="account-form"><input type="hidden" name="groupId" value={groupId}/><label>Type the exact group name ({group.name})<input name="confirmation" required autoComplete="off"/></label><label><input type="checkbox" name="confirm" value="yes" required/> I understand that this permanently deletes the group.</label><button className="button-secondary" type="submit">Permanently delete group</button></form></details>}
      </div>
    </main>
  );
}
