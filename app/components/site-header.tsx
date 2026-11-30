import Link from "next/link";
import NavDropdown from "./nav-dropdown";
import BrandLogo from "./brand-logo";
import MobileNavigation from "./mobile-navigation";
import ViewSwitch from "./view-switch";
import { createClient } from "../lib/supabase/server";
import { signOut } from "../profile/actions";

export default async function SiteHeader() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const [{count:unreadCount},{data:adminMembership},{data:settings}]=await Promise.all([
    user ? supabase.from("member_notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null) : Promise.resolve({count:0}),
    user ? supabase.from("omh_catalog_admins").select("user_id").eq("user_id", user.id).maybeSingle() : Promise.resolve({data:null}),
    supabase.from("omh_site_settings").select("announcement,announcement_enabled").eq("singleton",true).maybeSingle()
  ]);
  return (
    <header className="site-header omh-header">
      <div className="omh-view-toolbar"><ViewSwitch/></div>
      {settings?.announcement_enabled&&settings.announcement&&<div className="omh-announcement" role="status">{settings.announcement}</div>}
      <div className="omh-mobile-header"><Link href="/" className="omh-mobile-brand"><BrandLogo variant="icon"/><span>Our Movie House</span></Link>{user?<><Link href="/notifications" aria-label={`Notifications${unreadCount?`, ${unreadCount} unread`:""}`}>🔔{Boolean(unreadCount)&&<span className="omh-notice">{unreadCount}</span>}</Link><form action={signOut}><button type="submit">Sign out</button></form></>:<Link href="/login">Sign in</Link>}</div>
      <div className="omh-header-top">
        <Link href="/" className="omh-brand-link" aria-label="Our Movie House home"><BrandLogo variant="wordmark"/></Link>
        <div className="omh-account-nav">
          {user ? <>
            <Link href="/my-movie-house" className="omh-member-link">My Movie House</Link>
            <Link href="/notifications" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}>Notifications{Boolean(unreadCount) && <span className="omh-notice">{unreadCount}</span>}</Link>
            {adminMembership&&<Link href="/admin">Admin</Link>}
            <Link href="/profile">Account</Link>
            <form action={signOut} className="header-signout-form"><button type="submit" className="header-signout-button">Sign Out</button></form>
          </> : <Link href="/login" className="omh-member-link">Sign In / Join</Link>}
        </div>
      </div>
      <nav className="omh-main-nav" aria-label="Main navigation">
        <Link href="/">Home</Link>
        <Link href="/#movies">Movies</Link>
        <Link href="/rankings">Rankings</Link><NavDropdown label="Discover"><Link href="/collections">Seasonal Collections</Link><Link href="/compare">Compare Movies</Link><Link href="/random">Pick My Movie</Link><Link href="/rankings/people">Actor &amp; Director Rankings</Link>{user&&<Link href="/my-movie-house/following">People I Follow</Link>}</NavDropdown>
        <Link href="/people">People</Link>
        <NavDropdown label="Film History"><Link href="/timeline">Timeline</Link><Link href="/awards">Awards & Recognition</Link></NavDropdown>
        <NavDropdown label="Community"><Link href="/community">Community Home</Link><Link href="/lists">Community Lists</Link><Link href="/movie-of-the-month">Movie of the Month</Link><Link href="/polls">Community Polls</Link>{user && <><Link href="/clubs">Movie Clubs</Link><Link href="/friends">My Friends</Link><Link href="/families">My Families</Link><Link href="/events">Movie Nights</Link><Link href="/recommendations">Recommendations from Friends</Link></>}</NavDropdown>
        <NavDropdown label="Activities"><Link href="/trivia">Trivia Battle</Link><Link href="/education">Film Education</Link>{user && <><Link href="/classrooms">My Classrooms</Link><Link href="/my-movie-house/challenges">Viewing Challenges</Link></>}</NavDropdown>
        {user && <><NavDropdown label="My Library"><Link href="/my-movie-house/collection">My Movie Library</Link><Link href="/my-movie-house/collection?mode=check">Do I Own It?</Link></NavDropdown><Link href="/watchlist">Watchlist</Link></>}
      </nav>
      <MobileNavigation signedIn={Boolean(user)} admin={Boolean(adminMembership)}/>
    </header>
  );
}
