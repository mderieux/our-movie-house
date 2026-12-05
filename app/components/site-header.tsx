import Link from "next/link";
import {featureVisible} from "../lib/feature-preferences";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import NavDropdown from "./nav-dropdown";
import BrandLogo from "./brand-logo";
import MobileNavigation from "./mobile-navigation";
import ViewSwitch from "./view-switch";
import {createClient,getRenderUser} from "../lib/supabase/server";
import { signOut } from "../profile/actions";
import {validProfileAvatar} from "../lib/profile-avatar";

function SignedInIdentity({name,avatar,initial,compact=false}:{name:string;avatar:string|null;initial:string;compact?:boolean}){
  return <Link href="/profile" aria-label={`Signed in as ${name}. Open your profile and settings`} title={`Signed in as ${name}`} style={{display:"inline-flex",alignItems:"center",gap:compact?6:9,minHeight:44,minWidth:0,flexShrink:0,color:"#fff7e7",textDecoration:"none"}}>
    <span className="friend-avatar" aria-hidden="true" style={{position:"relative",width:compact?32:38,height:compact?32:38,flexBasis:compact?32:38,fontSize:compact?15:18}}>{initial}{avatar&&<img src={avatar} alt="" referrerPolicy="no-referrer" style={{position:"absolute",inset:0}}/>}</span>
    <span style={{display:"flex",flexDirection:"column",minWidth:0,maxWidth:compact?90:160,lineHeight:1.2,textAlign:"left"}}><strong style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontSize:compact?12:14}}>{name}</strong><small style={{display:"flex",alignItems:"center",gap:4,fontSize:11,color:"#e8c689",whiteSpace:"nowrap"}}><span aria-hidden="true" style={{width:7,height:7,borderRadius:"50%",background:"#92d9a0",flexShrink:0}}/>Signed in</small></span>
  </Link>;
}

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
      <nav className="omh-guest-nav" aria-label="Main navigation"><Link href="/" prefetch={false}>Home</Link><Link href="/movies">Movie Catalog</Link><Link href="/learn">Learn &amp; Play</Link><Link href="/about">About</Link><Link href="/login?next=%2F#auth-signin">Sign in</Link><Link href="/login?next=%2F#auth-register" className="omh-member-link">Join free</Link></nav>
    </div>
    <MobileNavigation signedIn={false} admin={false}/>
  </header>;
  const [hidden,{data:profile},{data:discovery}]=await Promise.all([
    getHiddenFeatures(user),
    supabase.rpc("get_shared_profile",{p_target:user.id}).maybeSingle().overrideTypes<{display_name:string;avatar_url:string|null},{merge:false}>(),
    supabase.rpc("get_my_discovery_settings").maybeSingle().overrideTypes<{username:string|null},{merge:false}>()
  ]);
  const displayName=profile?.display_name?.trim()||(typeof user.user_metadata?.display_name==="string"?user.user_metadata.display_name.trim():"");
  const username=discovery?.username?.trim();
  const identityName=username?`@${username}`:displayName.split(/\s+/)[0]||"Member";
  const initial=Array.from(displayName||username||"Member")[0]?.toUpperCase()||"M";
  const avatar=profile?.avatar_url&&validProfileAvatar(profile.avatar_url)?profile.avatar_url:null;
  const show=(id:typeof hidden[number])=>!hidden.includes(id);
  return (
    <header className="site-header omh-header">
      <div className="omh-view-toolbar"><ViewSwitch/></div>
      {settings?.announcement_enabled&&settings.announcement&&<div className="omh-announcement" role="status">{settings.announcement}</div>}
      <div className="omh-mobile-header"><Link href="/" prefetch={false} className="omh-mobile-brand"><BrandLogo variant="icon"/><span>Our Movie House</span></Link>{user?<><Link href="/notifications" aria-label={`Notifications${unreadCount?`, ${unreadCount} unread`:""}`}>🔔{Boolean(unreadCount)&&<span className="omh-notice">{unreadCount}</span>}</Link><SignedInIdentity name={identityName} avatar={avatar} initial={initial} compact/></>:<Link href="/login">Sign in</Link>}</div>
      <div className="omh-header-top">
        <Link href="/" prefetch={false} className="omh-brand-link" aria-label="Our Movie House home"><BrandLogo variant="wordmark"/></Link>
        <div className="omh-account-nav">
          {user ? <>
            <Link href="/my-movie-house" className="omh-member-link">My Movie House</Link>
            <Link href="/notifications" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}>Notifications{Boolean(unreadCount) && <span className="omh-notice">{unreadCount}</span>}</Link>
            {adminMembership&&<Link href="/admin">Admin</Link>}
            <NavDropdown label="Account & Settings"><Link href="/profile">Account &amp; privacy</Link><Link href="/profile/features">Customize Features</Link><Link href="/guide">Feature Guide</Link><Link href="/install">Add to Home Screen</Link><Link href="/about">About</Link></NavDropdown>
            <form action={signOut} className="header-signout-form"><button type="submit" className="header-signout-button">Sign Out</button></form>
            <SignedInIdentity name={identityName} avatar={avatar} initial={initial}/>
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
        {show("community")&&<NavDropdown label="Friends & Family"><Link href="/my-movie-house/connections">My Connections</Link><Link href="/friends">My Friends</Link><Link href="/families">Family Groups</Link><Link href="/community">Community Home</Link>{featureVisible("/movie-of-the-month",hidden)&&<Link href="/movie-of-the-month">Movie of the Month</Link>}<Link href="/recommendations">Recommendations from Friends</Link>{featureVisible("/events",hidden)&&<Link href="/events">Movie Nights</Link>}<Link href="/clubs">Movie Clubs</Link><Link href="/lists">Community Lists</Link><Link href="/polls">Community Polls</Link><Link href="/friends#invite-friends">Invite Friends</Link></NavDropdown>}
        {(show("discover")||show("history"))&&<NavDropdown label="Explore Cinema"><Link href="/explore">Explore Cinema Home</Link>{show("discover")&&<><Link href="/rankings">Movie Rankings</Link><Link href="/random">Pick My Movie</Link><Link href="/collections">Seasonal Collections</Link><Link href="/compare">Compare Movies</Link></>}{show("history")&&<><Link href="/people">People of Cinema</Link><Link href="/timeline">Cinema Timeline</Link><Link href="/awards">Awards &amp; Recognition</Link></>}{show("discover")&&<Link href="/rankings/people">Actor &amp; Director Rankings</Link>}</NavDropdown>}
        {featureVisible("/learn",hidden)&&<Link href="/learn">Learn &amp; Play</Link>}
      </nav>
      <MobileNavigation signedIn={Boolean(user)} admin={Boolean(adminMembership)} hidden={hidden}/>
    </header>
  );
}
