import Link from "next/link";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import {featureVisible} from "../lib/feature-preferences";
import {createClient} from "../lib/supabase/server";

const areas=[
 {title:"Movie Nights",description:"Plan screenings, invite friends and manage your RSVPs.",href:"/events"},
 {title:"Movie of the Month",description:"Nominate, vote for and discover the community’s selected film.",href:"/movie-of-the-month",public:true},
 {title:"Movie Clubs",description:"Join a cinema club and discuss films with other members.",href:"/clubs"},
 {title:"Community Movie Lists",description:"Discover film collections shared by members.",href:"/lists",public:true},
 {title:"Community Polls",description:"Vote on cinema topics and discover the results of closed polls.",href:"/polls",public:true},
 {title:"Trivia Battle",description:"Challenge your cinema knowledge.",href:"/trivia",public:true},
 {title:"Film Education",description:"Explore the rating rubric and learn to evaluate films.",href:"/education",public:true},
 {title:"Classrooms",description:"Organize film study and assignments.",href:"/classrooms"},
];
export default async function CommunityPage(){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 const hidden=await getHiddenFeatures(user);
 const monthlyVisible=featureVisible("/movie-of-the-month",hidden),pollsVisible=featureVisible("/polls",hidden);
 const [ballot,polls]=await Promise.all([
 monthlyVisible?supabase.from("omh_monthly_ballots").select("id,month,phase").order("month",{ascending:false}).limit(1).maybeSingle():Promise.resolve({data:null,error:null}),
 pollsVisible?supabase.from("omh_polls").select("id",{count:"exact",head:true}):Promise.resolve({count:0,error:null})]);
 return <main className="section omh-community-page omh-community-hub"><div className="container">
 <Link href="/" className="back-link">← Our Movie House</Link>
 <div className="eyebrow">Cinema brings us together</div>
 <h1 className="omh-page-title">Our Community</h1>
 <p className="account-intro">Discover films together, connect with other movie lovers and build shared cinema traditions.</p>
 {!user&&<p className="omh-section-note"><Link className="button-primary" href="/login">Sign in or join</Link> to access member activities.</p>}
 {user&&featureVisible("/my-movie-house/connections",hidden)&&<section className="account-card"><h2>My Connections</h2><p>Your friends, family groups, club memberships, invitations and recommendations have their own personal hub.</p><Link href="/my-movie-house/connections" className="button-primary">Open My Connections →</Link></section>}
 {(monthlyVisible||pollsVisible)&&<section className="account-card"><h2>Happening now</h2>{monthlyVisible&&(ballot.error?<p>Monthly ballot temporarily unavailable.</p>:ballot.data?<p><Link href={"/movie-of-the-month?ballot="+ballot.data.id}>Movie of the Month · {ballot.data.month.slice(0,7)}</Link> — {ballot.data.phase==="nominations"?"Nominations open":ballot.data.phase==="voting"?"Voting open":"View ballot results"}</p>:<p>No monthly ballot yet.</p>)}{pollsVisible&&!polls.error&&<p><Link href="/polls">Explore community polls ({polls.count??0})</Link></p>}</section>}
 <h2>Explore shared activities</h2><div className="omh-community-grid">{areas.filter(area=>featureVisible(area.href,hidden)).map(area=><article className="account-card" key={area.href}><h2>{area.title}</h2><p>{area.description}</p><Link className="button-secondary" href={user||area.public?area.href:"/login?next="+encodeURIComponent(area.href)}>{user||area.public?"Explore":"Sign in to access"} →</Link></article>)}</div>
 </div></main>;
}
