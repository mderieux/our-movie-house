import Link from "next/link";
import BrandLogo from "../components/brand-logo";
import {getRenderUser} from "../lib/supabase/server";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import {featureVisible} from "../lib/feature-preferences";

export const metadata={title:"Learn & Play | Our Movie House",description:"Test your film knowledge, learn to appreciate classic cinema and pursue your own cinema milestones."};
const groups=[
 {title:"Play",items:[
  {title:"Trivia Battle",description:"Play solo or in teams. Test your film knowledge with movie facts, production history and genre-based questions.",href:"/trivia",icon:"?",public:true},
  {title:"Awards Trivia",description:"Challenge yourself with questions about recorded film awards.",href:"/trivia/awards",icon:"☆",public:true}
 ]},
 {title:"Learn",items:[
  {title:"Film Education",description:"Explore our six weighted rating lenses and learn to evaluate films thoughtfully.",href:"/education",icon:"▤",public:true},
  {title:"Classrooms",description:"Private film-study groups and assignments for adult learners.",href:"/classrooms",icon:"▣",public:false}
 ]},
 {title:"Grow your cinema journey",items:[
  {title:"Viewing Challenges",description:"Choose personal viewing goals and track your progress through your private movie diary.",href:"/my-movie-house/challenges",icon:"✓",public:false},
  {title:"My Achievements",description:"Celebrate private milestones based on your ratings, viewings and collection.",href:"/my-movie-house/achievements",icon:"★",public:false}
 ]}
] as const;
export default async function LearnAndPlay(){
 const {data:{user}}=await getRenderUser();
 const hidden=await getHiddenFeatures(user);
 const visible=groups.map(group=>({...group,items:group.items.filter(item=>featureVisible(item.href,hidden))})).filter(group=>group.items.length);
 return <main className="section omh-community-page"><div className="container">
  <header className="omh-editorial-page-head"><div><div className="eyebrow">Celebrate the art of cinema</div><h1 className="omh-page-title">Learn &amp; Play</h1><p className="account-intro">Enjoy trivia, discover film history and deepen your appreciation of cinema.</p></div><div className="omh-editorial-brand"><BrandLogo variant="icon"/></div></header>
  {visible.map(group=><section key={group.title} className="omh-dashboard-section"><h2>{group.title}</h2><div className="omh-home-card-grid">{group.items.map(item=><Link key={item.href} className="omh-home-action" href={user||item.public?item.href:"/login?next="+encodeURIComponent(item.href)}><span aria-hidden="true">{item.icon}</span><div><strong>{item.title}</strong><small>{item.description}{!user&&!item.public?" Sign in to access.":""}</small></div></Link>)}</div></section>)}
  {!visible.length&&<p role="status">These features are currently hidden in your preferences. <Link href="/profile/features">Customize your features →</Link></p>}
  {user&&<p className="detail-muted">Personal achievements, viewing challenges and classroom records remain in your account. <Link href="/my-movie-house">Return to My Movie House →</Link></p>}
 </div></main>;
}
