import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";
import { signOut, updateProfile } from "./actions";

type ProfilePageProps = {
  searchParams: Promise<{ error?: string; message?: string }>;
};

export default async function ProfilePage({ searchParams }: ProfilePageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, avatar_url, bio")
    .eq("id", user.id)
    .maybeSingle();

  const displayName =
    profile?.display_name ||
    String(user.user_metadata?.display_name ?? "") ||
    String(user.email ?? "").split("@")[0];

  return (
    <main className="account-page">
      <div className="account-shell account-shell-narrow">
        <Link href="/" className="back-link">← Back to Our Movie House</Link>
        <div className="eyebrow">Your place in the community</div>
        <h1>My Profile</h1>
        <p className="account-intro">Manage the public details other movie lovers can see.</p>

        {params.error && <p className="account-alert account-error" role="alert">{params.error}</p>}
        {params.message && <p className="account-alert account-success" role="status">{params.message}</p>}

        <p className="profile-watchlist-link"><Link href="/watchlist" className="button-primary">Open My Watchlist</Link></p>
        <p className="profile-watchlist-link"><Link href="/families" className="button-secondary">Manage Family Groups</Link></p>
        <p className="profile-watchlist-link"><Link href="/friends" className="button-secondary">Manage Friends</Link></p>

        <section className="account-card">
          <form action={updateProfile} className="account-form">
            <label htmlFor="profileEmail">Email address</label>
            <input id="profileEmail" type="email" value={user.email ?? ""} disabled />
            <label htmlFor="profileDisplayName">Display name</label>
            <input id="profileDisplayName" name="displayName" type="text" defaultValue={displayName} maxLength={60} required />
            <label htmlFor="avatarUrl">Profile photo URL <span className="optional-label">(optional)</span></label>
            <input id="avatarUrl" name="avatarUrl" type="url" defaultValue={profile?.avatar_url ?? ""} placeholder="https://..." />
            <label htmlFor="profileBio">About me <span className="optional-label">(optional)</span></label>
            <textarea id="profileBio" name="bio" rows={5} maxLength={500} defaultValue={profile?.bio ?? ""} placeholder="Tell the community a little about your love of movies." />
            <button className="button-primary account-submit" type="submit">Save profile</button>
          </form>
        </section>

        <form action={signOut} className="signout-form">
          <button className="button-secondary" type="submit">Sign out</button>
        </form>
      </div>
    </main>
  );
}
