import Link from "next/link";
import SocialNav from "../components/social-nav";
import ConnectionActivity from "../components/connection-activity";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import {featureVisible} from "../lib/feature-preferences";
import {EventTime} from "../events/EventTime";
import {createClient} from "../lib/supabase/server";

const areas=[
 {title:"Friends",description:"Find members, build friendships and compare movie tastes.",href:"/friends"},
 {title:"Family Groups",description:"Share watchlists, movie ratings and opt-in movie libraries.",href:"/families"},
 {title:"Recommendations",description:"Send and receive film suggestions from friends.",href:"/recommendations"},
 {title:"Movie Nights",description:"Plan screenings, invite friends and manage your RSVPs.",href:"/events"},
 {title:"Movie of the Month",description:"Nominate, vote for and discover the community’s selected film.",href:"/movie-of-the-month",public:true},
 {title:"Movie Clubs",description:"Join a cinema club and discuss films with other members.",href:"/clubs"},
 {title:"Community Movie Lists",description:"Discover film collections shared by members.",href:"/lists",public:true},
 {title:"Community Polls",description:"Vote on cinema topics and discover the results of closed polls.",href:"/polls",public:true},
 {title:"Trivia Battle",description:"Challenge your cinema knowledge.",href:"/trivia",public:true},
 {title:"Film Education",description:"Explore the rating rubric and learn to evaluate films.",href:"/education",public:true},
 {title:"Classrooms",description:"Organize film study and assignments.",href:"/classrooms"},
 {title:"Member Notifications",description:"View your invitations and community updates.",href:"/notifications"},
];
export default async function CommunityPage(){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 const hidden=await getHiddenFeatures(user);
 const monthlyVisible=featureVisible("/movie-of-the-month",hidden),eventsVisible=featureVisible("/events",hidden),pollsVisible=featureVisible("/polls",hidden);
 const [ballot,polls,unread,requests,events]=await Promise.all([
 monthlyVisible?supabase.from("omh_monthly_ballots").select("id,month,phase").order("month",{ascending:false}).limit(1).maybeSingle():Promise.resolve({data:null,error:null}),
 pollsVisible?supabase.from("omh_polls").select("id",{count:"exact",head:true}):Promise.resolve({count:0,error:null}),
 user?supabase.from("member_notifications").select("id",{count:"exact",head:true}).eq("user_id",user.id).is("read_at",null):Promise.resolve({count:0,error:null}),
 user?supabase.from("friend_requests").select("id",{count:"exact",head:true}).eq("to_user_id",user.id).eq("status","pending"):Promise.resolve({count:0,error:null}),
 user&&eventsVisible?supabase.from("movie_nights").select("id,title,starts_at").eq("cancelled",false).gt("starts_at",new Date().toISOString()).order("starts_at").limit(3):Promise.resolve({data:[],error:null})]);
 return <main className="section omh-community-page omh-community-hub"><div className="container">
 <Link href="/" className="back-link">← Home</Link>
 <div className="eyebrow">Cinema brings us together</div>
 <h1 className="omh-page-title">Our Community</h1>
 <p className="account-intro">Discover films together, connect with other movie lovers and build shared cinema traditions.</p>
 {!user&&<p className="omh-section-note"><Link className="button-primary" href="/login">Sign in or join</Link> to access member activities.</p>}
 {user&&<SocialNav current="/community"/>}
 {user&&<section className="account-card"><h2>Your community updates</h2><div className="omh-link-grid"><Link href="/notifications">Unread notifications: {unread.error?"Unavailable":unread.count??0}</Link>{featureVisible("/friends",hidden)&&<Link href="/friends#friend-requests">Incoming friend requests: {requests.error?"Unavailable":requests.count??0}</Link>}{featureVisible("/recommendations",hidden)&&<Link href="/recommendations">Movie recommendations →</Link>}{featureVisible("/friends",hidden)&&<Link href="/friends#invite-friends">Invite friends to join →</Link>}</div>{eventsVisible&&<><h3>Upcoming movie nights</h3>{events.error?<p>Events unavailable.</p>:events.data?.length?events.data.map(e=><p key={e.id}><Link href={"/events?event="+e.id+"#event-"+e.id}>{e.title}</Link> · <EventTime value={e.starts_at}/></p>):<p>No upcoming movie nights.</p>}<Link href="/events">View movie nights →</Link></>}</section>}
 {(monthlyVisible||pollsVisible)&&<section className="account-card"><h2>Happening now</h2>{monthlyVisible&&(ballot.error?<p>Monthly ballot temporarily unavailable.</p>:ballot.data?<p><Link href={"/movie-of-the-month?ballot="+ballot.data.id}>Movie of the Month · {ballot.data.month.slice(0,7)}</Link> — {ballot.data.phase==="nominations"?"Nominations open":ballot.data.phase==="voting"?"Voting open":"View ballot results"}</p>:<p>No monthly ballot yet.</p>)}{pollsVisible&&!polls.error&&<p><Link href="/polls">Explore community polls ({polls.count??0})</Link></p>}</section>}
 {user&&!hidden.includes("community")&&!hidden.includes("activity_feed")&&<ConnectionActivity/>}
 <h2>Connect &amp; explore</h2><div className="omh-community-grid">{areas.filter(area=>featureVisible(area.href,hidden)).map(area=><article className="account-card" key={area.href}><h2>{area.title}</h2><p>{area.description}</p><Link className="button-secondary" href={user||area.public?area.href:"/login?next="+encodeURIComponent(area.href)}>{user||area.public?"Explore":"Sign in to access"} →</Link></article>)}</div>
 </div></main>;
}
