import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import { acceptFamilyInvitation } from "../actions";

type AcceptPageProps = {
  searchParams: Promise<{ token?: string; error?: string }>;
};

export default async function AcceptFamilyInvitationPage({ searchParams }: AcceptPageProps) {
  const params = await searchParams;
  const token = params.token ?? "";
  const validToken = /^[a-f0-9]{128}$/i.test(token);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!validToken) {
    return (
      <main className="account-page">
        <div className="account-shell account-shell-narrow">
          <h1>Invitation unavailable</h1>
          <p className="account-intro">This invitation link doesn't look valid.</p>
          <Link href="/families" className="button-primary">Go to My Family Groups</Link>
        </div>
      </main>
    );
  }

  const loginNext = `/families/accept?token=${token}`;

  return (
    <main className="account-page">
      <div className="account-shell account-shell-narrow">
        <Link href="/families" className="back-link">← My Family Groups</Link>
        <div className="eyebrow">You're invited</div>
        <h1>Join a Family Group</h1>
        <p className="account-intro">
          Accept this invitation to join the group and share its movie watchlist.
          The invitation is valid for seven days and is tied to the email address it was sent to.
        </p>
        {params.error && <p className="account-alert account-error" role="alert">{params.error}</p>}
        <section className="account-card">
          {user ? (
            <>
              <p>You're signed in as <strong>{user.email}</strong>. The invitation can only be accepted by the account with the matching email address.</p>
              <form action={acceptFamilyInvitation}>
                <input type="hidden" name="token" value={token} />
                <button className="button-primary account-submit" type="submit">Accept Invitation</button>
              </form>
            </>
          ) : (
            <>
              <p>Sign in or create an account using the email address the invitation was sent to.</p>
              <Link href={`/login?next=${encodeURIComponent(loginNext)}`} className="button-primary">Sign In or Create Account</Link>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
