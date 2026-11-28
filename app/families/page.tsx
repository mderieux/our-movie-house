import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";
import { createFamilyGroup } from "./actions";

type FamilyGroup = {
  id: string;
  name: string;
  visibility: "private" | "public";
  role: string;
};

type FamiliesPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function FamiliesPage({ searchParams }: FamiliesPageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("family_group_members")
    .select("group_id, role, family_group:family_groups!family_group_members_group_id_fkey(id, name, visibility)")
    .eq("user_id", user.id)
    .order("joined_at", { ascending: true });

  const groups: FamilyGroup[] = (data ?? []).flatMap((membership: any) => {
    const group = Array.isArray(membership.family_group)
      ? membership.family_group[0]
      : membership.family_group;
    return group ? [{ ...group, role: membership.role }] : [];
  });

  return (
    <main className="account-page">
      <div className="account-shell">
        <Link href="/profile" className="back-link">← Back to My Profile</Link>
        <div className="eyebrow">Watch movies together</div>
        <h1>My Family Groups</h1>
        <p className="account-intro">
          Create a group for your family or friends and keep a shared list of movies everyone wants to watch.
          Your personal watchlist stays separate.
        </p>

        {params.error && <p className="account-alert account-error" role="alert">{params.error}</p>}
        {error && <p className="account-alert account-error" role="alert">We couldn't load your groups. Please try again.</p>}

        <section className="account-card family-create-card">
          <h2>Create a family group</h2>
          <p>Choose a name and decide whether the group is public or private.</p>
          <form action={createFamilyGroup} className="account-form">
            <label htmlFor="familyGroupName">Group name</label>
            <input id="familyGroupName" name="name" type="text" maxLength={80} placeholder="The Smith Family" required />
            <label htmlFor="familyGroupVisibility">Who can find this group?</label>
            <select id="familyGroupVisibility" name="visibility" defaultValue="private">
              <option value="private">Private — members only</option>
              <option value="public">Public — discoverable by members</option>
            </select>
            <button className="button-primary account-submit" type="submit">Create Group</button>
          </form>
        </section>

        <section className="family-groups-section">
          <h2>Your groups</h2>
          {groups.length === 0 ? (
            <p className="detail-muted">You haven't joined a family group yet. Create your first group above.</p>
          ) : (
            <div className="family-group-grid">
              {groups.map((group) => (
                <article className="account-card family-group-card" key={group.id}>
                  <div className="eyebrow">{group.visibility} group · {group.role}</div>
                  <h3>{group.name}</h3>
                  <Link href={`/families/${group.id}`} className="button-primary">Open Shared Watchlist</Link>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
