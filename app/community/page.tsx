import Link from "next/link";
import BrandLogo from "../components/brand-logo";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import {featureVisible} from "../lib/feature-preferences";
import {createClient} from "../lib/supabase/server";

const areas=[
 {title:"Movie Nights",description:"Plan screenings, invite friends and manage your RSVPs.",href:"/events"},
 {title:"Movie of the Month",description:"Nominate, vote for and discover the community’s selected film.",href:"/movie-of-the-month",public:true},
 {title:"Movie Clubs",description:"Join a cinema club and discuss films with other members.",href:"/clubs"},
 {title:"Community Movie Lists",description:"Discover film collections shared by members.",href:"/lists",public:true},
 {title:"Community Polls",description:"Vote on cinema topics and discover the results of closed polls.",href:"/polls",public:true},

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
 <header className="omh-editorial-page-head"><div><div className="eyebrow">Cinema brings us together</div><h1 className="omh-page-title">Our Community</h1><p>Discover films together and build shared cinema traditions.</p></div><div className="omh-editorial-brand"><BrandLogo variant="icon"/></div></header>
 {!user&&<p className="omh-section-note"><Link className="button-primary" href="/login">Sign in or join</Link> to access member activities.</p>}
 {user&&featureVisible("/my-movie-house/connections",hidden)&&<section className="omh-dashboard-section"><h2>My people</h2><div className="omh-quiet-actions"><Link className="button-primary" href="/friends">My Friends</Link><Link className="button-secondary" href="/messages">My Messages</Link><Link className="button-secondary" href="/families">Family Groups</Link><Link href="/my-movie-house/connections">All connections →</Link></div></section>}
 {featureVisible("/events",hidden)&&<section className="omh-community-feature"><div className="eyebrow">Make a tradition</div><h2>Movie Nights</h2><p>Invite your favorite people, choose a film and enjoy the experience together.</p><Link className="button-primary" href={user?"/events":"/login?next=%2Fevents"}>{user?"Plan a movie night":"Sign in to plan a movie night"} →</Link></section>}
 {monthlyVisible&&<section className="omh-community-monthly"><div><div className="eyebrow">Watch together</div><h2>Movie of the Month</h2><p>{ballot.error?"Monthly ballot temporarily unavailable.":ballot.data?ballot.data.phase==="nominations"?"Nominations are open — help choose our next film.":ballot.data.phase==="voting"?"Voting is open — cast your vote.":"Discover the latest ballot and results.":"Nominate, vote for and discover our next community film."}</p></div><Link className="button-secondary" href={ballot.data?"/movie-of-the-month?ballot="+ballot.data.id:"/movie-of-the-month"}>Movie of the Month →</Link></section>}
 {areas.some(area=>!["/events","/movie-of-the-month"].includes(area.href)&&featureVisible(area.href,hidden))&&<details className="account-card omh-secondary-section"><summary>More community activities</summary><div className="omh-link-grid">{areas.filter(area=>!["/events","/movie-of-the-month"].includes(area.href)&&featureVisible(area.href,hidden)).map(area=><Link key={area.href} href={user||area.public?area.href:"/login?next="+encodeURIComponent(area.href)}>{area.title}{area.href==="/polls"&&!polls.error?" ("+(polls.count??0)+")":""} →</Link>)}</div></details>}

 </div></main>;
}
