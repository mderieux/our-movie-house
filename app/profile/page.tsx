import Link from "next/link";
import AvatarPicker from "./avatar-picker";
import AuthSubmit from "../components/auth-submit";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import { redirect } from "next/navigation";
import {createClient,getRenderUser} from "../lib/supabase/server";
import { signOut, updateProfile, changePassword, updateProfilePrivacy, updateDiscoverySettings, updateRatingSharing, updateActivitySharing, updateFriendLibrarySharing } from "./actions";

type ProfilePageProps = {
  searchParams: Promise<{ error?: string; message?: string }>;
};

export default async function ProfilePage({ searchParams }: ProfilePageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await getRenderUser();

  if (!user) redirect("/login");

  // All reads are scoped to the verified member; independent requests run concurrently.
  const userId=user.id;
  type RatedMovie = {
    movie_id: string;
    score: number;
    movie: { title: string; release_year: number | null; genre_1: string | null; genre_2: string | null } | null;
  };

  const [hidden,{data:testAccount},{data:profile},{data:discovery,error:discoveryError},{data:contact,error:contactError},{data:librarySharing,error:librarySharingError},{data:ratingSharing,error:ratingSharingError},{data:activitySharing,error:activityError},{ratings,ratingsError},{count:watchlistCount,error:watchlistError}]=await Promise.all([
    getHiddenFeatures(user),
    process.env.OMH_TEST_ACCOUNT_ENABLED==="true"?supabase.rpc("omh_is_test_account"):Promise.resolve({data:false}),
    supabase.rpc("get_shared_profile",{p_target:userId}).maybeSingle().overrideTypes<{ id: string; display_name: string; avatar_url: string | null; bio: string | null; profile_visibility: string }, { merge: false }>(),
    supabase.rpc("get_my_discovery_settings").maybeSingle().overrideTypes<{ username: string | null; email_discoverable: boolean }, { merge: false }>(),
    supabase.rpc("omh_get_my_contact_settings").maybeSingle().overrideTypes<{member_discoverable:boolean;accepts_friend_requests:boolean},{merge:false}>(),
    supabase.rpc("omh_friend_library_preferences",{p_target:userId}).maybeSingle().overrideTypes<{share_watchlist:boolean;share_collection:boolean},{merge:false}>(),
    supabase.from("omh_rating_sharing_preferences").select("visibility").eq("user_id",userId).maybeSingle(),
    supabase.rpc("omh_activity_preference"),
    (async()=>{
  const ratings: RatedMovie[] = [];
  let ratingsError = false;
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from("ratings")
      .select("movie_id, score, movie:movies!ratings_movie_id_fkey(title, release_year, genre_1, genre_2)")
      .eq("user_id", userId)
      .order("movie_id")
      .range(offset, offset + pageSize - 1);
    if (error) {
      console.error("Profile ratings:", error.message);
      ratingsError = true;
      break;
    }
    for (const row of data ?? []) {
      const score = Number(row.score);
      if (row.score == null || !Number.isFinite(score)) continue;
      const movie = Array.isArray(row.movie) ? row.movie[0] : row.movie;
      ratings.push({ movie_id: row.movie_id, score, movie: movie ?? null });
    }
    if (!data || data.length < pageSize) break;
  }


      return {ratings,ratingsError};
    })(),
    supabase.from("watchlist_items").select("id",{count:"exact",head:true}).eq("user_id",userId)
  ]);
  const ratingVisibility=ratingSharing?.visibility??"private";
  const legacySharing=ratingVisibility==="connections"||ratingVisibility==="members";
  const displayName=profile?.display_name||String(user.user_metadata?.display_name??"")||String(user.email??"").split("@")[0];

  const average = ratings.length
    ? ratings.reduce((sum, rating) => sum + rating.score, 0) / ratings.length
    : null;
  const genreCounts = new Map<string, number>();
  for (const rating of ratings) {
    for (const genre of new Set([rating.movie?.genre_1, rating.movie?.genre_2])) {
      if (genre) genreCounts.set(genre, (genreCounts.get(genre) ?? 0) + 1);
    }
  }
  const favoriteGenre = [...genreCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
  const ranked = [...ratings].sort((a, b) => b.score - a.score || (a.movie?.title ?? "").localeCompare(b.movie?.title ?? ""));
  const ranges = [1, 5, 6, 7, 8, 9].map((min, i, all) => {
    const max = all[i + 1] ?? 10;
    return { label: min === 9 ? "9–10" : min + "–<" + max, count: ratings.filter(r => r.score >= min && (min === 9 ? r.score <= 10 : r.score < max)).length };
  });

  return (
    <main className="account-page omh-profile-page">
      <div className="account-shell account-shell-narrow">
        <Link href="/" className="back-link">← Back to Our Movie House</Link>
        <div className="eyebrow">Your place in the community</div>
        <h1>My Profile</h1>
        <p className="account-intro">Your personal movie ratings, watchlist, and community connections.</p>

        {params.error && <p className="account-alert account-error" role="alert">{params.error}</p>}
        {params.message && <p className="account-alert account-success" role="status">{params.message}</p>}

        <nav className="omh-mobile-community-jumps" aria-label="Page sections"><a href="#profile-ratings">My ratings</a><a href="#profile-account">Edit profile</a><a href="#privacy">Privacy</a><a href="#rating-privacy">Rating sharing</a><a href="#activity-privacy">Activity sharing</a><a href="#password">Password</a><a href="#discovery">Discovery</a></nav>
        {testAccount===true&&<section className="account-card"><h2>Test account</h2><p>Personal testing only. Ratings are excluded from community averages. Shared actions are disabled.</p><Link href="/profile/test-account" className="button-secondary">Reset test data →</Link></section>}
        <p className="profile-watchlist-link"><Link href="/watchlist" className="button-primary">Open My Watchlist</Link></p>
        <div className="omh-link-grid" aria-label="My movie tools"><Link href="/my-movie-house">My Movie House dashboard</Link><Link href="/my-movie-house/collection">My Movie Library</Link><Link href="/my-movie-house/library#diary">My viewing diary</Link><Link href="/movies">Browse movies</Link></div>
        <p className="omh-profile-primary-links"><Link href="/profile/features" className="button-secondary">Customize my features</Link> <Link href="/guide" className="button-secondary">Feature guide</Link> <Link href="/start" className="button-secondary">Getting-started checklist</Link></p>
        {!hidden.includes("community")&&<><p className="profile-watchlist-link"><Link href="/families" className="button-secondary">Manage Family Groups</Link></p>
        <p className="profile-watchlist-link"><Link href="/recommendations" className="button-secondary">Movie Recommendations</Link></p>
        {!hidden.includes("movie_nights")&&<p className="profile-watchlist-link"><Link href="/events" className="button-secondary">My Movie Nights &amp; Events</Link></p>}
        <p className="profile-watchlist-link"><Link href="/friends" className="button-secondary">Manage Friends</Link></p></>}
        <p className="profile-watchlist-link"><Link href="/notifications" className="button-secondary">Notifications &amp; Email Preferences</Link></p>

        <section id="profile-ratings" className="account-card" style={{ marginBottom: 24 }}>
          <div className="eyebrow">Your movie journey</div>
          <h2>{displayName}</h2>
          {ratingsError && <p role="alert" className="account-alert account-error">Your ratings could not be fully loaded. Please refresh to see accurate statistics.</p>}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))", gap: 12, margin: "20px 0" }}>
            {[
              ["Movies rated", ratingsError ? "Unavailable" : String(ratings.length)],
              ["Average rating", ratingsError || average === null ? "—" : average.toFixed(3)],
              ["Watchlist movies", watchlistError ? "Unavailable" : String(watchlistCount ?? 0)],
              ["Most rated genre", ratingsError ? "—" : favoriteGenre ?? "—"],
            ].map(([label, value]) => (
              <div key={label} style={{ padding: 14, background: "var(--background)", border: "1px solid var(--border)", borderRadius: 4 }}>
                <span className="detail-label">{label}</span>
                <strong style={{ display: "block", fontSize: 20, color: "var(--burgundy)", overflowWrap: "anywhere" }}>{value}</strong>
              </div>
            ))}
          </div>
          {!ratingsError && ratings.length > 0 && (
            <>
              <h3>My Rating Distribution</h3>
              <div style={{ display: "grid", gap: 10, margin: "16px 0 24px" }}>
                {ranges.map(range => (
                  <div key={range.label} style={{ display: "grid", gridTemplateColumns: "65px 1fr 35px", gap: 10, alignItems: "center" }}>
                    <span>{range.label}</span>
                    <div style={{ background: "var(--background)", height: 12, borderRadius: 4, overflow: "hidden" }}>
                      <div style={{ width: (range.count / ratings.length * 100) + "%", height: "100%", background: "var(--burgundy)" }} />
                    </div>
                    <span style={{ textAlign: "right" }}>{range.count}</span>
                  </div>
                ))}
              </div>
              <h3>My Highest-Rated Movies</h3><p><Link className="button-secondary" href="/my-movie-house/rankings">View My Movie Rankings →</Link></p>
              <div style={{ margin: "12px 0 24px" }}>
                {ranked.slice(0, 5).map(rating => (
                  <Link className="omh-profile-rating-link" key={rating.movie_id} href={"/movies/" + rating.movie_id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
                    <span>{rating.movie?.title ?? "Movie"} {rating.movie?.release_year ? "(" + rating.movie.release_year + ")" : ""}</span>
                    <strong style={{ color: "var(--burgundy)" }}>{rating.score.toFixed(3)}</strong>
                  </Link>
                ))}
              </div>
              <details>
                <summary style={{ cursor: "pointer", color: "var(--burgundy)", fontWeight: 700 }}>View all my ratings ({ratings.length})</summary>
                <div style={{ marginTop: 12 }}>
                  {ranked.map(rating => (
                    <Link className="omh-profile-rating-link" key={rating.movie_id} href={"/movies/" + rating.movie_id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                      <span>{rating.movie?.title ?? "Movie"} {rating.movie?.release_year ? "(" + rating.movie.release_year + ")" : ""}</span>
                      <strong style={{ color: "var(--burgundy)" }}>{rating.score.toFixed(3)}</strong>
                    </Link>
                  ))}
                </div>
              </details>
            </>
          )}
          {!ratingsError && ratings.length === 0 && <p>Start rating movies to build your personal movie history. <Link href="/movies" style={{ color: "var(--burgundy)", textDecoration: "underline" }}>Explore the collection</Link>.</p>}
        </section>

        <section id="profile-account" className="account-card">
          <h2>Account Settings</h2>
          <form action={updateProfile} className="account-form">
            <label htmlFor="profileEmail">Email address</label>
            <input id="profileEmail" type="email" value={user.email ?? ""} disabled />
            <label htmlFor="profileDisplayName">Display name</label>
            <input id="profileDisplayName" name="displayName" type="text" defaultValue={displayName} maxLength={60} required />
            <AvatarPicker current={profile?.avatar_url??null}/>
            <label htmlFor="profileBio">About me <span className="optional-label">(optional)</span></label>
            <textarea id="profileBio" name="bio" rows={5} maxLength={500} defaultValue={profile?.bio ?? ""} placeholder="Tell the community a little about your love of movies." />
            <button className="button-primary account-submit" type="submit">Save profile</button>
          </form>
        </section>

        <section id="discovery" className="account-card" style={{marginTop:24}}>
          <h2>How Others Can Find Me</h2>
          <p>Choose whether other signed-in members can find you and send friend requests. Existing friendships, group memberships and pending requests are not removed when discovery is turned off.</p>
          {discoveryError||contactError?<p role="alert">Discovery settings could not be loaded.</p>:<form action={updateDiscoverySettings} className="account-form">
            <label style={{display:"flex",alignItems:"center",gap:10}}><input style={{width:"auto"}} type="checkbox" name="memberDiscoverable" defaultChecked={contact?.member_discoverable===true}/> Allow members to find my profile</label>
            <label style={{display:"flex",alignItems:"center",gap:10}}><input style={{width:"auto"}} type="checkbox" name="acceptsFriendRequests" defaultChecked={contact?.accepts_friend_requests===true}/> Allow new friend requests</label>
            <p className="detail-muted">Both are on by default for new members. Discovery off hides your name, username and email from member search; existing connections can still recognize you. Turning off requests prevents new requests, but you may still accept or decline existing ones.</p>
            <label htmlFor="memberUsername">Username (optional)</label>
            <input id="memberUsername" name="username" defaultValue={discovery?.username??""} minLength={3} maxLength={30} pattern="[A-Za-z0-9_]{3,30}" placeholder="classic_movie_fan" autoComplete="off"/>
            <p className="detail-muted">3–30 letters, numbers or underscores. Usernames are searchable when member discovery is enabled. Leave blank to remove yours.</p>
            <label style={{display:"flex",alignItems:"center",gap:10}}><input style={{width:"auto"}} type="checkbox" name="emailDiscoverable" defaultChecked={Boolean(discovery?.email_discoverable)}/> Allow members to find me using my exact email address</label>
            <p className="detail-muted">On by default for new accounts. Your email address is never returned in search results. This lets signed-in members who already know your exact email find you. Turn it off at any time.</p>
            <button className="button-primary account-submit" type="submit">Save Discovery Settings</button>
          </form>}
        </section>

        <section id="privacy" className="account-card" style={{marginTop:24}}>
          <h2>Profile Privacy</h2>
          <p>{ratingSharingError?"Choose who can view your profile details. Rating sharing settings are currently unavailable.":"Choose who can view your photo and biography. Your movie rating audience is controlled separately below."}</p>
          <form action={updateProfilePrivacy} className="account-form">
            <label htmlFor="profileVisibility">Who can see my profile details?</label>
            <select id="profileVisibility" name="visibility" defaultValue={profile?.profile_visibility ?? "private"}>
              <option value="private">Private — only me</option>
              <option value="connections">Friends and family groups</option>
              <option value="members">All signed-in members</option>
            </select>
            <p className="detail-muted">Your discovery settings above control whether unrelated members can find your identity. {ratingSharingError?"If independent rating sharing has not been activated, the previous profile-based sharing rules still apply.":"Changing profile visibility does not change your rating-sharing preference."} Your email, password and personal watchlist are never shared by this setting.</p>
            <button className="button-primary account-submit" type="submit">Save Privacy Settings</button>
          </form>
        </section>

        <section id="rating-privacy" className="account-card" style={{marginTop:24}}>
          <h2>Movie Rating Privacy</h2>
          <p>Control who can see your existing and future movie ratings independently of your profile photo and biography.</p>
          {ratingSharingError?<p role="status">Independent rating sharing is not available at the moment. No rating preference has been changed.</p>:testAccount===true?<p>Test-account ratings are always excluded from other members' views and community averages.</p>:<form action={updateRatingSharing} className="account-form">
            {legacySharing&&<p>Your previous sharing audience has been preserved. Select a new preference to replace it.</p>}
            <label htmlFor="ratingVisibility">Who can see my movie ratings?</label>
            <select id="ratingVisibility" name="ratingVisibility" defaultValue={legacySharing?"":ratingVisibility} required>
              {legacySharing&&<option value="" disabled>Choose a new audience</option>}
              <option value="private">Private — only me</option>
              <option value="friends">Friends only — accepted friends</option>
              <option value="family">Family only — shared family groups</option>
              <option value="public">Public — individual ratings visible to signed-in members</option>
            </select>
            <p className="detail-muted">Community averages include all genuine member ratings when at least three different members have rated a movie, regardless of this setting. Only the combined average and count are published; individual access is controlled separately. A small group average may still allow someone who knows the other scores to infer a score. Family-only and friends-only ratings are visible to the relevant current connections. Changing this setting affects individual visibility for existing and future ratings, not community averages, saved scores or separately submitted classroom assignments.</p>
            <label style={{display:"flex",gap:10,alignItems:"center"}}><input style={{width:"auto"}} type="checkbox" name="confirmRatingSharing" value="yes" required/> Apply this audience to my existing and future ratings.</label>
            <button className="button-primary account-submit" type="submit">Save Rating Privacy</button>
          </form>}
        </section>

        <section id="friend-library-privacy" className="account-card" style={{marginTop:24}}><h2>Watchlist and Collection Privacy</h2><p>Choose whether accepted friends can see the movies you want to watch and the films you own. Both are off by default. Family library sharing remains a separate choice for each group.</p>{librarySharingError?<p role="alert">Sharing preferences could not be loaded.</p>:testAccount===true?<p>Test accounts cannot share their libraries.</p>:<form action={updateFriendLibrarySharing} className="account-form"><label style={{display:"flex",alignItems:"center",gap:10}}><input style={{width:"auto"}} type="checkbox" name="shareWatchlist" defaultChecked={librarySharing?.share_watchlist===true}/> Share my watchlist with accepted friends</label><label style={{display:"flex",alignItems:"center",gap:10}}><input style={{width:"auto"}} type="checkbox" name="shareCollection" defaultChecked={librarySharing?.share_collection===true}/> Share my movie collection with accepted friends</label><p className="detail-muted">Sharing includes existing and future film titles, including personally added titles, and formats in your collection. Private storage locations, barcodes, notes and acquisition details are never included. Turning sharing off or ending a friendship immediately removes that access.</p><button className="button-primary" type="submit">Save Library Privacy</button></form>}</section>

        <section id="activity-privacy" className="account-card" style={{marginTop:24}}><h2>Connection Activity Privacy</h2><p>Choose whether your new or edited ratings can appear in the recent activity feed of your accepted friends and current family groups. Your existing rating audience also applies. Private ratings are never shared through the feed.</p><p>Only ratings updated after you enable sharing, within the last 30 days, can appear. Turning sharing off removes your entries from future feed requests. No watchlists, private messages or reviews are included.</p>{activityError?<p role="status">Activity sharing is not available at the moment.</p>:testAccount===true?<p>Test accounts cannot share activity.</p>:<form action={updateActivitySharing} className="account-form"><p><strong>Sharing is {activitySharing===true?"on":"off"}.</strong></p>{activitySharing===true?<button name="enabled" value="no" className="button-secondary" type="submit">Turn activity sharing off</button>:<><label style={{display:"flex",gap:10,alignItems:"center"}}><input style={{width:"auto"}} type="checkbox" name="confirm" value="yes" required/> I agree to share eligible future rating activity with my current friends and family connections.</label><button name="enabled" value="yes" className="button-primary" type="submit">Turn activity sharing on</button></>}</form>}</section>

        <section id="password" className="account-card" style={{ marginTop: 24 }}>
          <h2>Change Password</h2>
          <p>Confirm your current password before choosing a new one.</p>
          {params.error && <p role="alert" className="account-alert account-error">{params.error}</p>}
          {params.message && <p role="status" className="account-alert account-success">{params.message}</p>}
          <form action={changePassword} className="account-form">
            <label htmlFor="currentPassword">Current password</label>
            <input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required />
            <label htmlFor="newPassword">New password</label>
            <input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
            <label htmlFor="confirmPassword">Confirm new password</label>
            <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
            <AuthSubmit className="button-primary account-submit">Change Password</AuthSubmit>
          </form>
        </section>

        <form action={signOut} className="signout-form">
          <button className="button-secondary" type="submit">Sign out</button>
        </form>
      </div>
    </main>
  );
}
