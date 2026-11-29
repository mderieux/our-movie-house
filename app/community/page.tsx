import Link from "next/link";
import {createClient} from "../lib/supabase/server";

const areas=[
 {title:"Community Polls",description:"Vote on cinema topics and discover the results of closed polls.",href:"/polls",public:true},
 {title:"Community Movie Lists",description:"Discover film collections shared by members.",href:"/lists",public:true},
 {title:"Movie of the Month",description:"Nominate, vote for and discover the community’s selected film.",href:"/movie-of-the-month",public:true},
 {title:"Movie Clubs",description:"Join a cinema club and discuss films with other members.",href:"/clubs"},
 {title:"Friends",description:"Find members, build friendships and compare movie tastes.",href:"/friends"},
 {title:"Family Groups",description:"Share watchlists and discover your family's movie ratings.",href:"/families"},
 {title:"Movie Nights",description:"Plan screenings, invite friends and manage your RSVPs.",href:"/events"},
 {title:"Recommendations",description:"Send and receive film suggestions from friends.",href:"/recommendations"},
 {title:"Trivia Battle",description:"Challenge your cinema knowledge.",href:"/trivia",public:true},
 {title:"Film Education",description:"Explore the rating rubric and learn to evaluate films.",href:"/education",public:true},
 {title:"Classrooms",description:"Organize film study and assignments.",href:"/classrooms"},
 {title:"Member Notifications",description:"View your invitations and community updates.",href:"/notifications"}
];
export default async function CommunityPage(){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 return <main className="section"><div className="container">
 <Link href="/" className="back-link">← Home</Link>
 <div className="eyebrow">Cinema brings us together</div>
 <h1 className="omh-page-title">Our Community</h1>
 <p className="account-intro">Discover films together, connect with other movie lovers and build shared cinema traditions.</p>
 {!user&&<p className="omh-section-note"><Link className="button-primary" href="/login">Sign in or join</Link> to access member activities.</p>}
 <div className="omh-community-grid">{areas.map(area=><article className="account-card" key={area.href}><h2>{area.title}</h2><p>{area.description}</p><Link className="button-secondary" href={user||area.public?area.href:"/login"}>{user||area.public?"Explore":"Sign in to access"} →</Link></article>)}</div>
 </div></main>;
}
