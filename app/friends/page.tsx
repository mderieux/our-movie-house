import Link from "next/link";
import MemberAvatar from "../components/member-avatar";
import SocialNav from "../components/social-nav";
import InviteFriends from "../components/invite-friends";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";
import { removeFriendship, respondToFriendRequest, sendFriendRequest, cancelFriendRequest } from "./actions";
type FriendsPageProps = { searchParams: Promise<{ q?: string; mode?: string; error?: string; message?: string }> };
type Profile = { id: string; display_name: string; avatar_url: string | null; bio: string | null; username?: string | null };
type FriendRequest = { id: string; from_user_id: string; to_user_id: string; created_at: string };
export default async function FriendsPage({ searchParams }: FriendsPageProps) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0,254) : "";
  const mode = typeof params.mode === "string" && ["all","name","username","email"].includes(params.mode) ? params.mode : "all";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: requests,error:requestsError }, { data: friendships,error:friendsError }] = await Promise.all([
    supabase.from("friend_requests").select("id, from_user_id, to_user_id, created_at").or(`from_user_id.eq.${user.id},to_user_id.eq.${user.id}`).eq("status", "pending").order("created_at", { ascending: false }),
    supabase.from("friendships").select("id, user_low_id, user_high_id, created_at").or(`user_low_id.eq.${user.id},user_high_id.eq.${user.id}`).order("created_at", { ascending: false }),
  ]);
  let searchResults: Profile[] = [];
  let searchError = false;
  if (query.length >= 2) {
    const { data, error } = await supabase.rpc("search_members",{p_query:query,p_mode:mode});
    searchError=Boolean(error);
    searchResults = (data ?? []) as Profile[];
  }
  const pendingRequests = (requests ?? []) as FriendRequest[];
  const incoming = pendingRequests.filter((request) => request.to_user_id === user.id);
  const outgoing = pendingRequests.filter((request) => request.from_user_id === user.id);
  const friendRows = friendships ?? [];
  const friendIds = friendRows.map((friend: any) => friend.user_low_id === user.id ? friend.user_high_id : friend.user_low_id);
  const profileIds = [...new Set([...incoming.map((request) => request.from_user_id), ...outgoing.map((request) => request.to_user_id), ...friendIds, ...searchResults.map((profile) => profile.id)])];
  const { data: relatedProfiles } = profileIds.length ? await supabase.from("omh_member_directory").select("id, display_name, avatar_url, bio").in("id", profileIds) : { data: [] as Profile[] };
  const profiles = new Map((relatedProfiles ?? []).map((profile: Profile) => [profile.id, profile]));
  const friendIdSet = new Set(friendIds);
  const incomingIdSet = new Set(incoming.map((request) => request.from_user_id));
  const outgoingIdSet = new Set(outgoing.map((request) => request.to_user_id));
  const searchSection=(<section id="friend-search" className="account-card friends-search-card">
        <h2>Find movie lovers</h2><p>Search by full or partial display name, username, or exact email address (if the member has enabled email discovery).</p>
        <form action="/friends" method="get" className="account-form">
          <label htmlFor="memberSearchMode">Search by</label>
          <select id="memberSearchMode" name="mode" defaultValue={mode}>
            <option value="all">All search methods</option><option value="name">Display name</option><option value="username">Username</option><option value="email">Exact email address</option>
          </select>
          <label htmlFor="memberSearchQuery">Find a member</label>
          <input id="memberSearchQuery" name="q" type="search" defaultValue={query} minLength={2} maxLength={254} placeholder="Name, @username, or email address" autoComplete="off" enterKeyHint="search" required/>
          <div style={{display:"flex",gap:12,flexWrap:"wrap"}}><button className="button-primary" type="submit">Search</button><Link className="button-secondary" href="/friends">Clear Search</Link></div>
        </form>
        <p className="detail-muted" style={{marginTop:12}}>Only members who opt in can be found by email. Email addresses are never shown in results.</p>
        {searchError && <p role="alert" className="account-alert account-error">Search is temporarily unavailable. Please try again.</p>}
        {query.length > 0 && query.length < 2 && <p className="detail-muted">Enter at least two characters to search.</p>}
        {query.length >= 2 && !searchError && <div className="friends-list">{searchResults.length === 0 ? <p className="detail-muted">No members found matching “{query}”.</p> : searchResults.map((profile) => (
          <article className="friend-row" key={profile.id}>
            <Link className="friend-avatar" href={"/members/"+profile.id} aria-label={"View "+profile.display_name+" profile"}><MemberAvatar src={profile.avatar_url} name={profile.display_name}/></Link>
            <div className="friend-person"><strong><Link href={"/members/" + profile.id} style={{textDecoration:"underline"}}>{profile.display_name}</Link></strong>{profile.username && <small>@{profile.username}</small>}{profile.bio && <p>{profile.bio}</p>}</div>
            <div className="friend-row-action">{requestsError||friendsError ? <span className="friend-status">Connection status unavailable</span> : friendIdSet.has(profile.id) ? <span className="friend-status">Friends</span> : incomingIdSet.has(profile.id) ? <a className="friend-status" href="#friend-requests">Respond to request →</a> : outgoingIdSet.has(profile.id) ? <span className="friend-status">Request sent</span> : <form action={sendFriendRequest}><input type="hidden" name="userId" value={profile.id} /><button className="button-primary" type="submit">Add Friend</button></form>}</div>
          </article>
        ))}</div>}
      </section>);
  return (
    <main className="account-page omh-community-page omh-friends-page"><div className="account-shell">
      <Link href="/community" className="back-link">← Community</Link>
      <div className="eyebrow">The Our Movie House community</div><h1 className="omh-page-title">My Friends</h1>
      <p className="account-intro">Connect with other movie lovers. Friendships are mutual, so both people must accept before you become friends.</p>
      {params.error && <p className="account-alert account-error" role="alert">{params.error}</p>}
      {params.message && <p className="account-alert account-success" role="status">{params.message}</p>}
      <SocialNav current="/friends"/>
      <div className="omh-social-status"><a href="#my-friends"><strong>{friendsError?"—":friendRows.length}</strong> Friends</a><a href="#friend-requests"><strong>{requestsError?"—":incoming.length}</strong> Incoming requests</a><a href="#friend-search">Find friends →</a><a href="#invite-friends">Invite friends to join →</a></div>
      {(requestsError||friendsError)&&<p role="alert" className="account-alert account-error">Some connection details are unavailable. Please refresh.</p>}
      <nav className="omh-mobile-community-jumps" aria-label="Page sections"><a href="#friend-search">Find friends</a><a href="#friend-requests">Requests</a><a href="#my-friends">My friends</a></nav>{query&&searchSection}
<section id="friend-requests" className="friends-section"><h2>Friend requests {incoming.length > 0 && <span className="friends-count">{incoming.length}</span>}</h2>
        {requestsError ? <p>Incoming requests unavailable.</p> : incoming.length === 0 ? <p className="omh-social-empty">You don't have any incoming friend requests.</p> : <div className="friends-list">{incoming.map((request) => {
          const profile = profiles.get(request.from_user_id);
          return <article className="friend-row" key={request.id}>
            <div className="friend-avatar"><MemberAvatar src={profile?.avatar_url} name={profile?.display_name}/></div>
            <div className="friend-person"><strong>{profile?.display_name ?? "Our Movie House member"}</strong><small>Sent you a friend request</small></div>
            <div className="friend-row-action friend-response-actions">
              <form action={respondToFriendRequest}><input type="hidden" name="requestId" value={request.id} /><input type="hidden" name="response" value="accepted" /><button className="button-primary" type="submit">Accept</button></form>
              <form action={respondToFriendRequest}><input type="hidden" name="requestId" value={request.id} /><input type="hidden" name="response" value="declined" /><button className="button-secondary" type="submit">Decline</button></form>
            </div>
          </article>;
        })}</div>}
        {outgoing.length > 0 && <div className="friends-outgoing"><h3>Sent requests</h3><div className="friends-list">{outgoing.map((request) => {
          const profile=profiles.get(request.to_user_id);
          return <article key={request.id} className="friend-row"><div className="friend-avatar"><MemberAvatar src={profile?.avatar_url} name={profile?.display_name}/></div><div className="friend-person"><strong>{profile?.display_name??"Member"}</strong><small>Pending acceptance</small></div><div className="friend-row-action"><form action={cancelFriendRequest}><input type="hidden" name="requestId" value={request.id}/><button className="button-secondary" type="submit">Cancel request</button></form></div></article>;
        })}</div></div>}
      </section>
      <section id="my-friends" className="friends-section"><h2>Your friends ({friendRows.length})</h2>
        {friendsError ? <p>Friends unavailable.</p> : friendRows.length === 0 ? <p className="omh-social-empty">Your friends will appear here after a request is accepted.</p> : <div className="friends-list">{friendRows.map((friend: any) => {
          const friendId = friend.user_low_id === user.id ? friend.user_high_id : friend.user_low_id;
          const profile = profiles.get(friendId);
          return <article className="friend-row omh-accepted-friend" key={friend.id}>
            <Link href={"/members/" + friendId} className="friend-avatar" aria-label="View friend profile"><MemberAvatar src={profile?.avatar_url} name={profile?.display_name}/></Link>
            <div className="friend-person"><strong><Link href={"/members/" + friendId} style={{textDecoration:"underline"}}>{profile?.display_name ?? "Our Movie House member"}</Link></strong>{profile?.bio && <p>{profile.bio}</p>}</div>
            <div className="omh-friend-tools"><Link href={"/messages?friend="+friendId} className="button-primary">Message</Link><Link href={"/recommendations?friend="+friendId+"#recommend-send"} className="button-secondary">Recommend a film</Link><Link href={"/members/"+friendId+"#member-compare"} className="button-secondary">Compare ratings</Link><Link href={"/members/"+friendId+"#member-together"} className="button-secondary">Watch together</Link><details><summary>Manage friendship</summary><form action={removeFriendship}><input type="hidden" name="friendshipId" value={friend.id}/><label><input name="confirm" type="checkbox" value="yes" required/> Confirm removal</label><button className="button-secondary" type="submit">Remove Friend</button></form></details></div>
          </article>;
        })}</div>}
      </section>
{!query&&searchSection}
<InviteFriends/>
    </div></main>
  );
}