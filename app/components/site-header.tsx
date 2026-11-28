import Link from "next/link";
import { createClient } from "../lib/supabase/server";
import { signOut } from "../profile/actions";

export default async function SiteHeader() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="logo">
          OUR <span>MOVIE</span> HOUSE
        </Link>

        <nav className="main-nav" aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link href="/#movies">Movies</Link>
          <Link href="/#people">People</Link>
          <Link href="/#timeline">Timeline</Link>
          <Link href="/#community">Community</Link>
          {user ? (
            <>
              <Link href="/watchlist">My Watchlist</Link>
              <Link href="/families">My Families</Link>
              <Link href="/friends">My Friends</Link>
              <Link href="/events">Events</Link>
              <Link href="/profile" className="account-nav-profile">My Profile</Link>
              <form action={signOut} className="header-signout-form">
                <button type="submit" className="header-signout-button">Sign Out</button>
              </form>
              <span className="signed-in-indicator" aria-label="You are signed in">
                Signed in
              </span>
            </>
          ) : (
            <Link href="/login" className="account-nav-login">Sign In / Join</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
