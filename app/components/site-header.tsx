import Link from "next/link";
import {featureVisible} from "../lib/feature-preferences";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import NavDropdown from "./nav-dropdown";
import BrandLogo from "./brand-logo";
import MobileNavigation from "./mobile-navigation";
import ViewSwitch from "./view-switch";
import {createClient,getRenderUser} from "../lib/supabase/server";
import { signOut } from "../profile/actions";

export default async function SiteHeader() {
  const supabase = await createClient();
  const { data: { user } } = await getRenderUser();
  const [{count:unreadCount},{data:adminMembership},{data:settings}]=await Promise.all([
    user ? supabase.from("member_notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null).is("archived_at",null) : Promise.resolve({count:0}),
    user ? supabase.from("omh_catalog_admins").select("user_id").eq("user_id", user.id).maybeSingle() : Promise.resolve({data:null}),
    supabase.from("omh_site_settings").select("announcement,announcement_enabled").eq("singleton",true).maybeSingle()
  ]);
  if(!user)return <header className="site-header omh-header omh-guest-header">
    <div className="omh-view-toolbar"><ViewSwitch/></div>
    {settings?.announcement_enabled&&settings.announcement&&<div className="omh-announcement" role="status">{settings.announcement}</div>}
    <div className="omh-mobile-header"><Link href="/" prefetch={false} className="omh-mobile-brand"><BrandLogo variant="icon"/><span>Our Movie House</span></Link><Link href="/login?next=%2F#auth-signin">Sign in</Link></div>
    <div className="omh-header-top"><Link href="/" prefetch={false} className="omh-brand-link" aria-label="Our Movie House home"><BrandLogo variant="wordmark"/></Link>
      <nav className="omh-guest-nav" aria-label="Main navigation"><Link href="/" prefetch={false}>Home</Link><Link href="/movies">Movie Catalog</Link><Link href="/about">About</Link><Link href="/login?next=%2F#auth-signin">Sign in</Link><Link href="/login?next=%2F#auth-register" className="omh-member-link">Join free</Link></nav>
    </div>
    <MobileNavigation signedIn={false} admin={false}/>
  </header>;
  const hidden=await getHiddenFeatures(user);
  const show=(id:typeof hidden[number])=>!hidden.includes(id);
  return (
    <header className="site-header omh-header">
      <div className="omh-view-toolbar"><ViewSwitch/></div>
      {settings?.announcement_enabled&&settings.announcement&&<div className="omh-announcement" role="status">{settings.announcement}</div>}
      <div className="omh-mobile-header"><Link href="/" prefetch={false} className="omh-mobile-brand"><BrandLogo variant="icon"/><span>Our Movie House</span></Link>{user?<><Link href="/notifications" aria-label={`Notifications${unreadCount?`, ${unreadCount} unread`:""}`}>🔔{Boolean(unreadCount)&&<span className="omh-notice">{unreadCount}</span>}</Link><Link href="/profile" aria-label="Account & settings">Account</Link></>:<Link href="/login">Sign in</Link>}</div>
      <div className="omh-header-top">
        <Link href="/" prefetch={false} className="omh-brand-link" aria-label="Our Movie House home"><BrandLogo variant="wordmark"/></Link>
        <div className="omh-account-nav">
          {user ? <>
            <Link href="/my-movie-house" className="omh-member-link">My Movie House</Link>
            <Link href="/notifications" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}>Notifications{Boolean(unreadCount) && <span className="omh-notice">{unreadCount}</span>}</Link>
            {adminMembership&&<Link href="/admin">Admin</Link>}
            <NavDropdown label="Account & Settings"><Link href="/profile">Account &amp; privacy</Link><Link href="/profile/features">Customize Features</Link><Link href="/guide">Feature Guide</Link><Link href="/install">Add to Home Screen</Link><Link href="/about">About</Link></NavDropdown>
            <form action={signOut} className="header-signout-form"><button type="submit" className="header-signout-button">Sign Out</button></form>
          </> : <Link href="/login" className="omh-member-link">Sign In / Join</Link>}
        </div>
      </div>
      <nav className="omh-main-nav" aria-label="Main navigation">
        <Link href="/" prefetch={false}>Our Movie House</Link>
        <Link href="/my-movie-house">My Movie House</Link>
        <Link href="/movies">Movie Catalog</Link>
        <Link href="/my-movie-house/ratings">My Ratings</Link>
        <Link href="/watchlist">Watchlist</Link>
        <NavDropdown label="My Movie Tools"><Link href="/my-movie-house/rankings">My Movie Rankings</Link>{featureVisible("/discover",hidden)&&<Link href="/discover">My Movie Discovery</Link>}<Link href="/my-movie-house/collection">My Movie Library</Link><Link href="/my-movie-house/collection?mode=check">Do I Own It?</Link>{show("extras")&&<><Link href="/my-movie-house/library#diary">Movie Diary</Link><Link href="/my-movie-house/library#lists">My Lists</Link><Link href="/my-movie-house/following">People I Follow</Link></>}<Link href="/my-movie-house/personal-titles">Private Movie Titles</Link>{show("extras")&&<><Link href="/my-movie-house/achievements">Achievements</Link><Link href="/my-movie-house/recap">Annual Recap</Link></>}</NavDropdown>
        {show("community")&&<NavDropdown label="Friends & Family"><Link href="/my-movie-house/connections">My Connections</Link><Link href="/friends">My Friends</Link><Link href="/families">Family Groups</Link><Link href="/community">Community Home</Link><Link href="/recommendations">Recommendations from Friends</Link>{featureVisible("/events",hidden)&&<Link href="/events">Movie Nights</Link>}<Link href="/clubs">Movie Clubs</Link><Link href="/lists">Community Lists</Link><Link href="/polls">Community Polls</Link><Link href="/friends#invite-friends">Invite Friends</Link></NavDropdown>}
        {(show("discover")||show("history"))&&<NavDropdown label="Explore Cinema"><Link href="/explore">Explore Cinema Home</Link>{show("discover")&&<><Link href="/rankings">Movie Rankings</Link><Link href="/random">Pick My Movie</Link><Link href="/collections">Seasonal Collections</Link><Link href="/compare">Compare Movies</Link></>}{show("history")&&<><Link href="/people">People of Cinema</Link><Link href="/timeline">Cinema Timeline</Link><Link href="/awards">Awards &amp; Recognition</Link></>}{show("discover")&&<Link href="/rankings/people">Actor &amp; Director Rankings</Link>}</NavDropdown>}
        {(featureVisible("/movie-of-the-month",hidden)||featureVisible("/trivia",hidden)||show("activities"))&&<NavDropdown label="Fun & Activities">{featureVisible("/movie-of-the-month",hidden)&&<Link href="/movie-of-the-month">Movie of the Month</Link>}{featureVisible("/trivia",hidden)&&<Link href="/trivia">Trivia Battle</Link>}{show("activities")&&<><Link href="/my-movie-house/challenges">Viewing Challenges</Link><Link href="/education">Film Education</Link><Link href="/classrooms">My Classrooms</Link></>}</NavDropdown>}
      </nav>
      <MobileNavigation signedIn={Boolean(user)} admin={Boolean(adminMembership)} hidden={hidden}/>
    </header>
  );
}
