import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient,getRenderUser} from "../../lib/supabase/server";
import {getHiddenFeatures} from "../../lib/feature-preferences-server";
import {featureVisible} from "../../lib/feature-preferences";
import ConnectionActivity from "../../components/connection-activity";
import PendingInvitations from "../../families/PendingInvitations";
import SocialNav from "../../components/social-nav";
export const metadata={title:"My Connections",robots:{index:false,follow:false}};
export default async function MyConnections(){
 const s=await createClient();const {data:{user}}=await getRenderUser();if(!user)redirect("/login?next=%2Fmy-movie-house%2Fconnections");
 const hidden=await getHiddenFeatures(user);
 const community=featureVisible("/friends",hidden);
 const [requests,unread]=await Promise.all([
  community?s.from("friend_requests").select("id",{count:"exact",head:true}).eq("to_user_id",user.id).eq("status","pending"):Promise.resolve({count:null,error:null}),
  s.from("member_notifications").select("id",{count:"exact",head:true}).eq("user_id",user.id).is("read_at",null).is("archived_at",null)
 ]);
 const tools=[
  ["My Friends","Find members, manage friendships and compare movie tastes.","/friends","◎"],
  ["My Family Groups","Shared watchlists, ratings, libraries and group activities.","/families","◎"],
  ["My Movie Clubs","Open clubs you own or have joined.","/clubs?view=mine","▣"],
  ["Recommendations from Friends","Send and receive personal film suggestions.","/recommendations","★"],
  ["My Movie Nights","Host screenings and respond to invitations.","/events","◷"],
  ["My Messages","Chat privately with accepted friends.","/messages","✉"],
  ["Notifications & Inbox","Read, archive and restore your private member updates.","/notifications","!"],
  ["Invite Friends","Welcome someone new to Our Movie House.","/friends#invite-friends","+"],
 ] as const;
 return <main className="section omh-member-dashboard"><div className="container">
  <Link href="/my-movie-house" className="back-link">← My Movie House</Link><div className="eyebrow">My cinema community</div><h1 className="omh-page-title">My Connections</h1><p className="account-intro">The people and groups I share cinema with.</p>
  <SocialNav current="/my-movie-house/connections"/>
  <section id="connection-updates" className="omh-dashboard-section"><h2>My updates</h2><div className="omh-social-status">{community&&<Link href="/friends#friend-requests"><strong>{requests.error?"—":requests.count??0}</strong> Pending friend requests</Link>}<Link href="/notifications?filter=unread"><strong>{unread.error?"—":unread.count??0}</strong> Unread updates</Link>{community&&<Link href="/families#family-pending">Family invitations →</Link>}</div>{community&&<PendingInvitations from="families"/>}</section>
  <section className="omh-dashboard-section"><h2>My people &amp; groups</h2><div className="omh-home-card-grid">{tools.filter(([, ,href])=>featureVisible(href,hidden)).map(([title,description,href,icon])=><Link key={href} className="omh-home-action" href={href}><span aria-hidden="true">{icon}</span><div><strong>{title}</strong><small>{description}</small></div></Link>)}</div></section>
  {community&&!hidden.includes("activity_feed")&&<ConnectionActivity/>}
  <p className="detail-muted">Your personal connections and individual ratings remain subject to your privacy choices. <Link href="/profile#privacy">Manage privacy →</Link></p>
  {community&&<Link href="/community" className="button-secondary">Explore Our Community →</Link>}
 </div></main>;
}
