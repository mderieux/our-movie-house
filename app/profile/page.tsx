import Link from "next/link";
import AvatarPicker from "./avatar-picker";
import AuthSubmit from "../components/auth-submit";
import ViewSwitch from "../components/view-switch";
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

  const [{data:testAccount},{data:profile,error:profileError},{data:discovery,error:discoveryError},{data:contact,error:contactError},{data:librarySharing,error:librarySharingError},{data:ratingSharing,error:ratingSharingError},{data:activitySharing,error:activityError}]=await Promise.all([
    process.env.OMH_TEST_ACCOUNT_ENABLED==="true"?supabase.rpc("omh_is_test_account"):Promise.resolve({data:false}),
    supabase.rpc("get_shared_profile",{p_target:userId}).maybeSingle().overrideTypes<{ id: string; display_name: string; avatar_url: string | null; bio: string | null; profile_visibility: string }, { merge: false }>(),
    supabase.rpc("get_my_discovery_settings").maybeSingle().overrideTypes<{ username: string | null; email_discoverable: boolean }, { merge: false }>(),
    supabase.rpc("omh_get_my_contact_settings").maybeSingle().overrideTypes<{member_discoverable:boolean;accepts_friend_requests:boolean},{merge:false}>(),
    supabase.rpc("omh_friend_library_preferences",{p_target:userId}).maybeSingle().overrideTypes<{share_watchlist:boolean;share_collection:boolean},{merge:false}>(),
    supabase.from("omh_rating_sharing_preferences").select("visibility").eq("user_id",userId).maybeSingle(),
    supabase.rpc("omh_activity_preference"),

  ]);
  const ratingVisibility=ratingSharing?.visibility??"private";
  const legacySharing=ratingVisibility==="connections"||ratingVisibility==="members";
  const displayName=profile?.display_name||String(user.user_metadata?.display_name??"")||String(user.email??"").split("@")[0];


  const status=(value:unknown)=>typeof value==="boolean"?(value?"On":"Off"):"Unavailable";
  const audience:Record<string,string>={private:"Only me",connections:"Friends and family",members:"Signed-in members",friends:"Accepted friends",family:"My family groups",public:"Signed-in members"};
  const overview=[
    ["Find my profile",contactError?"Unavailable":status(contact?.member_discoverable),"#discovery"],
    ["Receive friend requests",contactError?"Unavailable":status(contact?.accepts_friend_requests),"#discovery"],
    ["Find by exact email",discoveryError||contactError?"Unavailable":contact?.member_discoverable===false?"Off — profile search disabled":status(discovery?.email_discoverable),"#discovery"],
    ["Profile details",profileError||!profile?"Unavailable":audience[profile.profile_visibility]??"Unavailable","#privacy"],
    ["Individual ratings",testAccount===true?"Only me":ratingSharingError?"Unavailable":!ratingSharing?"Not explicitly set — review below":audience[ratingVisibility]??"Unavailable","#rating-privacy"],
    ["Watchlist shared with friends",testAccount===true?"Off":librarySharingError?"Unavailable":status(librarySharing?.share_watchlist),"#friend-library-privacy"],
    ["Collection shared with friends",testAccount===true?"Off":librarySharingError?"Unavailable":status(librarySharing?.share_collection),"#friend-library-privacy"],
    ["Family library sharing","Set separately for each group","/my-movie-house/collection/family"],
    ["Rating activity sharing",testAccount===true?"Off":activityError?"Unavailable":status(activitySharing),"#activity-privacy"],
    ["Movie diary","Private","/my-movie-house/library#diary"],
  ];
  return (
    <main className="account-page omh-profile-page">
      <div className="account-shell account-shell-narrow">
        <Link href="/my-movie-house" className="back-link">← My Movie House</Link>
        <div className="eyebrow">Your place in the community</div>
        <h1>My Settings</h1>
        <p className="account-intro">Manage your account, privacy, security and preferences.</p>

        {params.error && <p className="account-alert account-error" role="alert">{params.error}</p>}
        {params.message && <p className="account-alert account-success" role="status">{params.message}</p>}

        <nav className="omh-settings-grid" aria-label="Settings categories">
          {[["My Profile","Name, photo and biography","#profile-account"],["Privacy & Sharing","Review who can find you and what you share","#privacy-summary"],["Customize My Movie House","Choose which hubs and features appear","/profile/features"],["Notifications & Email","Manage optional emails and your inbox","#notification-settings"],["Account & Security","Change password and sign out","#password"],["Display & Accessibility","Switch layout and install the site","#display-settings"]].map(([title,description,href])=><Link className="omh-home-action" key={href} href={href}><div><strong>{title}</strong><small>{description}</small></div><span aria-hidden="true">→</span></Link>)}
        </nav>
        {testAccount===true&&<section className="account-card"><h2>Test account</h2><p>Personal testing only. Ratings are excluded from community averages. Shared actions are disabled.</p><Link href="/profile/test-account" className="button-secondary">Reset test data →</Link></section>}
        <section id="profile-ratings" className="omh-settings-legacy"><Link href="/my-movie-house/ratings">My Ratings →</Link></section>
        <section id="profile-account" className="account-card">
          <h2>My Profile</h2>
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

        <section id="privacy-summary" className="account-card omh-settings-summary"><h2>Privacy &amp; Sharing</h2><p>Review your saved settings at a glance. Select a row to manage that preference.</p><dl>{overview.map(([label,value,href])=><div key={label}><dt><Link href={href}>{label}</Link></dt><dd>{value}</dd></div>)}</dl><p className="detail-muted">Activity sharing is additionally limited by your rating audience. Community averages include genuine member scores only when at least three distinct members have rated the film. Individual access is controlled separately.</p><div className="omh-link-grid"><a href="#discovery">Member discovery →</a><a href="#privacy">Profile privacy →</a><a href="#rating-privacy">Rating sharing →</a><a href="#friend-library-privacy">Library sharing →</a><a href="#activity-privacy">Activity sharing →</a></div></section>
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

        <section id="notification-settings" className="account-card" style={{marginTop:24}}><h2>Notifications &amp; Email</h2><p>Manage your private inbox and choose which optional activity emails you receive.</p><div className="omh-link-grid"><Link href="/notifications">Notifications &amp; inbox →</Link><Link href="/notifications/email">Email preferences →</Link><Link href="/families">Family group email settings →</Link></div></section>
        <section id="password" className="account-card" style={{ marginTop: 24 }}>
          <h2>Account &amp; Security</h2><h3>Change Password</h3>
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

        <section id="display-settings" className="account-card" style={{marginTop:24}}><h2>Display &amp; Accessibility</h2><p>Choose the website layout for this device. Automatic follows the screen size.</p><ViewSwitch/><div className="omh-link-grid"><Link href="/install">Add to home screen →</Link><Link href="/guide">Feature guide →</Link><Link href="/start">Getting-started checklist →</Link></div></section>
        <form action={signOut} className="signout-form">
          <button className="button-secondary" type="submit">Sign out</button>
        </form>
      </div>
    </main>
  );
}
