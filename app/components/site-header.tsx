import Link from "next/link";
import { createClient } from "../lib/supabase/server";
import { signOut } from "../profile/actions";

export default async function SiteHeader() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { count: unreadCount } = user ? await supabase.from("member_notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null) : { count: 0 };

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="logo">
          OUR <span>MOVIE</span> HOUSE
        </Link>

        <nav className="main-nav" aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link href="/#movies">Movies</Link>
          <Link href="/people">People</Link><Link href="/awards">Awards</Link>
          <Link href="/#timeline">Timeline</Link>
          <Link href="/#community">Community</Link>
          <Link href="/trivia">Trivia Battle</Link>
          <Link href="/education">Film Education</Link>
          {user ? (
            <>
              <Link href="/watchlist">My Watchlist</Link>
              <Link href="/families">My Families</Link>
              <Link href="/classrooms">My Classrooms</Link>
              <Link href="/friends">My Friends</Link>
              <Link href="/events">Events</Link>
              <Link href="/notifications" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`} style={{display:"inline-flex",alignItems:"center",gap:5,whiteSpace:"nowrap"}}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>
                {Boolean(unreadCount) && <span style={{background:"#792f3b",color:"#fff",borderRadius:12,padding:"1px 6px",fontSize:11,fontWeight:700}}>{(unreadCount ?? 0)>99?"99+":unreadCount}</span>}
              </Link>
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
