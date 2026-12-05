import Link from "next/link";
import SocialNav from "../components/social-nav";
import PendingInvitations from "./PendingInvitations";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";
import { createFamilyGroup, joinPublicFamilyGroup } from "./actions";

type FamiliesPageProps = {
  searchParams: Promise<{ error?: string; inviteUrl?: string; message?:string }>;
};

export default async function FamiliesPage({ searchParams }: FamiliesPageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: memberships, error } = await supabase
    .from("family_group_members")
    .select("group_id, role, family_group:family_groups!family_group_members_group_id_fkey(id, name, visibility)")
    .eq("user_id", user.id)
    .order("joined_at", { ascending: true });

  const groups = (memberships ?? []).flatMap((membership: any) => {
    const group = Array.isArray(membership.family_group) ? membership.family_group[0] : membership.family_group;
    return group ? [{ ...group, role: membership.role }] : [];
  });
  const memberGroupIds = new Set(groups.map((group: { id: string }) => group.id));

  const { data: publicGroups,error:publicGroupsError } = await supabase
    .from("family_groups")
    .select("id, name, created_at")
    .eq("visibility", "public")
    .order("created_at", { ascending: false })
    .limit(50);

  const discoverableGroups = (publicGroups ?? []).filter((group: { id: string }) => !memberGroupIds.has(group.id));

  return (
    <main className="account-page omh-community-page">
      <div className="account-shell">
        <Link href="/community" className="back-link">← Community</Link>
        <div className="eyebrow">Watch movies together</div>
        <h1 className="omh-page-title">My Family Groups</h1>
        <p className="account-intro">
          Create a group for your family or friends and keep a shared list of movies everyone wants to watch.
          Your personal watchlist stays separate.
        </p>

        <SocialNav current="/families"/>
        <div className="omh-social-status"><a href="#your-family-groups"><strong>{error?"—":groups.length}</strong> My groups</a><a href="#family-pending">Invitations →</a><a href="#family-create">Create group →</a></div>
        {params.message&&<p className="account-alert account-success" role="status">{params.message}</p>}
        <nav className="omh-mobile-community-jumps" aria-label="Page sections"><a href="#your-family-groups">My groups</a><a href="#family-pending">Invitations</a><a href="#family-create">Create group</a><a href="#family-discover">Discover</a></nav><div id="family-pending"><PendingInvitations from="families"/></div>
        {params.error && <p className="account-alert account-error" role="alert">{params.error}</p>}
        {params.inviteUrl && (
          <section className="account-card invite-link-card">
            <h2>Invitation link created</h2>
            <p>Share this link with the person you invited. It expires in seven days and only works for the email address you entered.</p>
            <p className="invite-link-value"><a href={params.inviteUrl}>{params.inviteUrl}</a></p>
          </section>
        )}
        {error && <p className="account-alert account-error" role="alert">We couldn't load your groups. Please try again.</p>}

        <section id="your-family-groups" className="family-groups-section">
          <h2>Your groups</h2>
          {error ? <p>Group list unavailable.</p> : groups.length === 0 ? (
            <p className="omh-social-empty">You haven't joined a family group yet. Create your first group or join a public one below.</p>
          ) : (
            <div className="family-group-grid">
              {groups.map((group: any) => (
                <article className="account-card family-group-card" key={group.id}>
                  <div className="eyebrow">{group.visibility} group · {group.role}</div>
                  <h3>{group.name}</h3>
                  <Link href={`/families/${group.id}`} className="button-primary">Open Family Group</Link><p><Link href={"/messages/family?group="+group.id}>Family conversation →</Link></p>
                  <p><Link href={`/families/${group.id}/library`}>Family Movie Library →</Link></p>
                </article>
              ))}
            </div>
          )}
        </section>

        <section id="family-create" className="account-card family-create-card">
          <h2>Create a family group</h2>
          <p>Choose a name and decide whether the group is public or private.</p>
          <form action={createFamilyGroup} className="account-form">
            <label htmlFor="familyGroupName">Group name</label>
            <input id="familyGroupName" name="name" type="text" maxLength={80} placeholder="The Smith Family" required />
            <label htmlFor="familyGroupVisibility">Who can find this group?</label>
            <select id="familyGroupVisibility" name="visibility" defaultValue="private">
              <option value="private">Private — members only</option>
              <option value="public">Public — anyone can join</option>
            </select>
            <button className="button-primary account-submit" type="submit">Create Group</button>
          </form>
        </section>

        <section id="family-discover" className="family-groups-section">
          <h2>Discover public groups</h2>
          <p className="account-intro">Public groups can be joined without an invitation. Private groups require an invitation from an owner or administrator.</p>
          {publicGroupsError ? <p role="alert">Public groups temporarily unavailable.</p> : discoverableGroups.length === 0 ? (
            <p className="omh-social-empty">There are no other public groups available right now.</p>
          ) : (
            <div className="family-group-grid">
              {discoverableGroups.map((group: any) => (
                <article className="account-card family-group-card" key={group.id}>
                  <div className="eyebrow">Public group</div>
                  <h3>{group.name}</h3>
                  <form action={joinPublicFamilyGroup}>
                    <input type="hidden" name="groupId" value={group.id} />
                    <button className="button-primary" type="submit">Join Group</button>
                  </form>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
