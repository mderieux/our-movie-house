import Link from "next/link";
import {featureVisible} from "../lib/feature-preferences";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import NavDropdown from "./nav-dropdown";
import BrandLogo from "./brand-logo";
import MobileNavigation from "./mobile-navigation";
import ViewSwitch from "./view-switch";
import MessageLiveRefresh from "./message-live-refresh";
import {createClient,getRenderUser} from "../lib/supabase/server";
import { signOut } from "../profile/actions";
import {validProfileAvatar} from "../lib/profile-avatar";

function SignedInIdentity({name,avatar,initial,unreadCount,messageCount,admin,compact=false}:{name:string;avatar:string|null;initial:string;unreadCount:number|null;messageCount:number|null;admin:boolean;compact?:boolean}){
  const combined=(unreadCount??0)+(messageCount??0);
  return <div className="omh-member-identity-stack">
    <NavDropdown className="omh-member-identity-menu" ariaLabel={`Signed in as ${name}. Account menu${combined? `, ${combined} unread updates`:""}`} label={
      <span className="omh-member-identity-label">
        <span className="omh-member-avatar-wrap">
          <span className="friend-avatar" aria-hidden="true" style={{position:"relative",width:compact?32:40,height:compact?32:40,flexBasis:compact?32:40,fontSize:compact?15:18}}>{initial}{avatar&&<img src={avatar} alt="" referrerPolicy="no-referrer" style={{position:"absolute",inset:0}}/>}</span>
          {Boolean(combined)&&<span className="omh-member-unread" aria-hidden="true">{combined}</span>}
        </span>
        <span className="omh-member-identity-text" style={{maxWidth:compact?90:160}}><strong title={name}>{name}</strong><small><span aria-hidden="true"/>Signed in</small></span>
      </span>
    }>
      <Link href="/my-movie-house">My Movie House</Link>
      <Link href="/messages">My Messages{Boolean(messageCount)&&<span className="omh-notice">{messageCount} unread</span>}</Link>
      <Link href="/notifications">Notifications{Boolean(unreadCount)&&<span className="omh-notice">{unreadCount} unread</span>}</Link>
      <Link href="/profile">Account &amp; privacy</Link>
      <Link href="/profile/features">Customize Features</Link>
      <Link href="/guide">Feature Guide</Link>
      <Link href="/install">Add to Home Screen</Link>
      <Link href="/about">About</Link>
      {admin&&<Link href="/admin" className="omh-member-admin">Admin</Link>}
      <form action={signOut} className="header-signout-form"><button type="submit" className="header-signout-button">Sign Out</button></form>
    </NavDropdown>
    <div className="omh-member-view"><ViewSwitch/></div>
  </div>;
}

const identityStyles=`
.omh-header .omh-member-identity-stack{display:flex;flex-direction:column;align-items:flex-end;gap:0;min-width:0;flex-shrink:0}
.omh-header .omh-member-identity-menu{position:relative;min-width:0}
.omh-header .omh-member-identity-menu>summary{display:flex;align-items:center;gap:8px;cursor:pointer;list-style:none;min-height:44px;color:#fff7e7}
.omh-header .omh-member-identity-menu>summary::-webkit-details-marker{display:none}
.omh-header .omh-member-identity-menu>summary::after{content:"";width:6px;height:6px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg);flex:none;margin:0 2px 3px 0}
.omh-header .omh-member-identity-menu[open]>summary::after{transform:rotate(225deg);margin-bottom:-3px}
.omh-header .omh-member-identity-label{display:flex;align-items:center;gap:8px;min-width:0}
.omh-header .omh-member-avatar-wrap{position:relative;display:inline-flex;flex:none}
.omh-header .omh-member-unread{position:absolute;top:-5px;right:-7px;min-width:19px;height:19px;padding:0 4px;display:flex;align-items:center;justify-content:center;border:1px solid #fff7e7;border-radius:999px;background:#a62e42;color:white;font:700 11px/1 system-ui,sans-serif;box-sizing:border-box;z-index:1}
.omh-header .omh-member-identity-text{display:flex;flex-direction:column;min-width:0;line-height:1.25;text-align:left;font-size:13px}
.omh-header .omh-member-identity-text strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.omh-header .omh-member-identity-text small{display:flex;align-items:center;gap:4px;font-size:11px;color:#e8c689;white-space:nowrap}
.omh-header .omh-member-identity-text small span{width:7px;height:7px;border-radius:50%;background:#92d9a0;flex:none}
.omh-header .omh-member-identity-menu>div{position:absolute;top:100%;right:0;left:auto;z-index:100;min-width:200px;max-width:min(280px,90vw);background:#38242a;color:#fff7e7;border:1px solid #8b6554;box-shadow:0 8px 24px #0004;padding:6px;border-radius:5px;display:grid}
.omh-header .omh-member-identity-menu:not([open])>div{display:none}
.omh-header .omh-member-identity-menu>div>a{min-height:44px;display:flex;align-items:center;padding:8px 10px;white-space:normal;border-radius:4px;overflow-wrap:anywhere;font-size:13px}
.omh-header .omh-member-identity-menu>div>a:hover,.omh-header .omh-member-identity-menu>div>a:focus-visible{background:#ffffff12;color:#f4d392}
.omh-header .omh-member-identity-menu>summary:focus-visible{outline:2px solid #e8c689;outline-offset:3px}
.omh-header .omh-member-identity-menu .header-signout-form{margin:4px 0 0;padding-top:4px;border-top:1px solid #79565c}
.omh-header .omh-member-identity-menu .header-signout-button{width:100%;min-height:44px;padding:8px 10px;color:#fff7e7;font-size:13px;text-align:left;justify-content:flex-start;background:transparent;border:0;border-radius:4px;cursor:pointer;text-decoration:none}
.omh-header .omh-member-identity-menu .header-signout-button:hover,.omh-header .omh-member-identity-menu .header-signout-button:focus-visible{background:#ffffff12;color:#f4d392}
.omh-header .omh-mobile-header .omh-member-identity-text{font-size:12px}
.omh-header .omh-mobile-header .omh-member-identity-label{gap:6px}
.omh-header .omh-member-view{margin-top:4px;max-width:100%}
.omh-header .omh-member-view .omh-view-switch{justify-content:flex-end;gap:6px;font-size:12px;white-space:nowrap}
.omh-header .omh-member-view .omh-view-switch select{min-height:36px;max-width:122px;font-size:13px}
.omh-header .omh-mobile-header .omh-member-view .omh-view-switch{font-size:11px;gap:4px}
.omh-header .omh-mobile-header .omh-member-view .omh-view-switch select{min-height:44px;max-width:110px;font-size:16px}
@media print{.omh-member-view{display:none!important}}

`;

export default async function SiteHeader() {
  const supabase = await createClient();
  const { data: { user } } = await getRenderUser();
  const [{count:unreadCount},{count:directMessageCount},familySummary,{data:adminMembership},{data:settings}]=await Promise.all([
    user ? supabase.from("member_notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null).is("archived_at",null) : Promise.resolve({count:0}),
    user ? supabase.from("omh_direct_messages").select("id",{count:"exact",head:true}).eq("recipient_id",user.id).is("read_at",null) : Promise.resolve({count:0}),
    user ? supabase.rpc("omh_family_message_summary") : Promise.resolve({data:[]}),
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
  const familyCount=(familySummary.data??[]).reduce((sum:number,row:{unread_count:number|string;muted:boolean})=>sum+(row.muted?0:Number(row.unread_count)||0),0);
  const messageCount=(directMessageCount??0)+familyCount;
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
      <MessageLiveRefresh userId={user.id}/>
      {settings?.announcement_enabled&&settings.announcement&&<div className="omh-announcement" role="status">{settings.announcement}</div>}
      <style>{identityStyles}</style>
      <div className="omh-mobile-header"><Link href="/" prefetch={false} className="omh-mobile-brand"><BrandLogo variant="icon"/><span>Our Movie House</span></Link><SignedInIdentity name={identityName} avatar={avatar} initial={initial} unreadCount={unreadCount} messageCount={messageCount} admin={Boolean(adminMembership)} compact/></div>
      <div className="omh-header-top">
        <Link href="/" prefetch={false} className="omh-brand-link" aria-label="Our Movie House home"><BrandLogo variant="wordmark"/></Link>
        <div className="omh-account-nav">
          <SignedInIdentity name={identityName} avatar={avatar} initial={initial} unreadCount={unreadCount} messageCount={messageCount} admin={Boolean(adminMembership)}/>
        </div>
      </div>
      <nav className="omh-main-nav" aria-label="Main navigation">
        <Link href="/" prefetch={false}>Our Movie House</Link>
        <NavDropdown label="My Movie House">
          <Link href="/my-movie-house">Personal Homepage</Link>
          <Link href="/my-movie-house/ratings">My Ratings</Link>
          <Link href="/my-movie-house/rankings">My Movie Rankings</Link>
          <Link href="/watchlist">My Watchlist</Link>
          <Link href="/my-movie-house/collection">My Movie Library</Link>
          <Link href="/my-movie-house/collection?mode=check">Do I Own It?</Link>
          {show("extras")&&<><Link href="/my-movie-house/library#diary">My Movie Diary</Link><Link href="/my-movie-house/library#lists">My Lists</Link></>}
          {featureVisible("/discover",hidden)&&<Link href="/discover">My Movie Discovery</Link>}
          {show("extras")&&<><Link href="/my-movie-house/following">People I Follow</Link><Link href="/my-movie-house/achievements">My Achievements</Link><Link href="/my-movie-house/recap">Annual Cinema Recap</Link></>}
          <Link href="/my-movie-house/personal-titles">Private Movie Titles</Link>
        </NavDropdown>
        <NavDropdown label="Movies">
          <Link href="/movies">Movie Catalog</Link>
          {show("discover")&&<><Link href="/rankings">Community Movie Rankings</Link><Link href="/compare">Compare Movies</Link><Link href="/random">Pick My Movie</Link><Link href="/collections">Seasonal Collections</Link></>}
          <Link href="/movies/suggest">Suggest a Classic</Link>
        </NavDropdown>
        {show("community")&&<NavDropdown label="Friends & Family"><Link href="/messages">My Messages</Link><Link href="/my-movie-house/connections">My Connections</Link><Link href="/friends">My Friends</Link><Link href="/families">Family Groups</Link>{featureVisible("/events",hidden)&&<Link href="/events">Movie Nights</Link>}{featureVisible("/movie-of-the-month",hidden)&&<Link href="/movie-of-the-month">Movie of the Month</Link>}<Link href="/community">Community Home</Link><Link href="/recommendations">Recommendations from Friends</Link><Link href="/clubs">Movie Clubs</Link><Link href="/lists">Community Lists</Link><Link href="/polls">Community Polls</Link><Link href="/friends#invite-friends">Invite Friends</Link></NavDropdown>}
        {(show("discover")||show("history"))&&<NavDropdown label="Explore Cinema"><Link href="/explore">Explore Cinema Home</Link>{show("history")&&<><Link href="/people">People of Cinema</Link><Link href="/timeline">Cinema Timeline</Link><Link href="/awards">Awards &amp; Recognition</Link></>}{show("discover")&&<Link href="/rankings/people">Actor &amp; Director Rankings</Link>}</NavDropdown>}
        {featureVisible("/learn",hidden)&&<NavDropdown label="Learn & Play"><Link href="/learn">Learn &amp; Play Hub</Link>{featureVisible("/trivia",hidden)&&<><Link href="/trivia">Trivia Battle</Link><Link href="/trivia/awards">Awards Trivia</Link></>}{featureVisible("/education",hidden)&&<><Link href="/education">Movie Rating Education</Link><Link href="/classrooms">Classrooms</Link><Link href="/my-movie-house/challenges">Viewing Challenges</Link></>}</NavDropdown>}
      </nav>
      <MobileNavigation signedIn={Boolean(user)} admin={Boolean(adminMembership)} hidden={hidden}/>
    </header>
  );
}
