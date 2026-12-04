"use client";
import Link from "next/link";
import {featureVisible,type HiddenFeatures} from "../lib/feature-preferences";
import {usePathname} from "next/navigation";
import {useState,useEffect} from "react";
type Item=[string,string,string];
const guestItems:Item[]=[["Feature guide","/guide","?"],["Install app","/install","↓"],["People of Cinema","/people","◎"],["Film history","/timeline","◷"],["Trivia Battle","/trivia","?"]];
const memberGroups:{title:string;items:Item[]}[]=[
 {title:"Movie Catalog",items:[["Suggest a Classic","/movies/suggest","+"]]},
 {title:"My Movie House",items:[["My Movie Rankings","/my-movie-house/rankings","★"],["My Ratings","/profile#profile-ratings","★"],["My Movie House Overview","/my-movie-house","⌂"],["Do I Own It?","/my-movie-house/collection?mode=check","✓"],["Movie Diary & Lists","/my-movie-house/library","☷"],["People I Follow","/my-movie-house/following","◎"],["Private Movie Titles","/my-movie-house/personal-titles","▤"],["Achievements","/my-movie-house/achievements","☆"],["Annual Recap","/my-movie-house/recap","◷"]]},
 {title:"Friends & Family",items:[["My Friends","/friends","◎"],["Family Groups","/families","◎"],["Community Home","/community","◎"],["Recommendations from Friends","/recommendations","★"],["Movie Nights","/events","◷"],["Movie Clubs","/clubs","◎"],["Community Lists","/lists","☷"],["Community Polls","/polls","✓"],["Invite Friends","/friends#invite-friends","+"]]},
 {title:"Explore Cinema",items:[["Movie Rankings","/rankings","★"],["Pick My Movie","/random","↻"],["Seasonal Collections","/collections","▤"],["Compare Movies","/compare","⇄"],["People of Cinema","/people","◎"],["Cinema Timeline","/timeline","◷"],["Awards & Recognition","/awards","☆"],["Actor & Director Rankings","/rankings/people","★"]]},
 {title:"Fun & Activities",items:[["Movie of the Month","/movie-of-the-month","☆"],["Trivia Battle","/trivia","?"],["Viewing Challenges","/my-movie-house/challenges","☆"],["Film Education","/education","▤"],["My Classrooms","/classrooms","▤"]]},
 {title:"Account & Settings",items:[["Notifications","/notifications","!"],["Account & privacy","/profile","⚙"],["Customize Features","/profile/features","⚙"],["Feature Guide","/guide","?"],["Add to Home Screen","/install","↓"],["About","/about","i"]]}
];
export default function MobileNavigation({signedIn,admin,hidden=[]}:{signedIn:boolean;admin:boolean;hidden?:HiddenFeatures}){
 const path=usePathname(),[more,setMore]=useState(false);
 const dismiss=()=>{setMore(false);document.getElementById("omh-mobile-more")?.focus();};
 useEffect(()=>{setMore(false)},[path]);
 useEffect(()=>{if(!more)return;document.querySelector<HTMLElement>("#omh-mobile-menu button")?.focus();const close=(e:KeyboardEvent)=>{if(e.key==="Escape"){setMore(false);document.getElementById("omh-mobile-more")?.focus()}};window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close)},[more]);
 const collection="/my-movie-house/collection";
 const groups=signedIn?memberGroups.map(g=>({...g,items:g.title==="Account & Settings"&&admin?[...g.items,["Admin","/admin","⚙"] as Item]:g.items})):[{title:"Explore",items:guestItems}];
 const tabs:Item[]=signedIn?[["Home","/","⌂"],["Catalog","/movies","▣"],["Library",collection,"▤"],["Watchlist","/watchlist","♡"]]:[["Home","/","⌂"],["Catalog","/movies","▣"],["About","/about","i"],["Join free","/login?next=%2F#auth-register","+"]];
 return <div className="omh-mobile-shell">{more&&<><button className="omh-mobile-shade" aria-label="Close menu" onClick={dismiss}/><nav id="omh-mobile-menu" className="omh-mobile-menu" aria-label="More navigation"><div className="omh-mobile-menu-heading"><strong>Your Movie House</strong><button type="button" onClick={dismiss}>Close ×</button></div>{groups.map(({title,items})=>{const visible=items.filter(([,href])=>featureVisible(href,hidden));return visible.length?<details key={title} className="omh-menu-group omh-mobile-menu-disclosure" open={title==="My Movie House"||title==="Friends & Family"||title==="Explore"}><summary>{title}</summary><div className="omh-mobile-menu-grid">{visible.map(([name,href,icon])=><Link key={href} href={href} aria-current={href===path?"page":undefined} onClick={()=>setMore(false)}><span aria-hidden="true">{icon}</span>{name}</Link>)}</div></details>:null;})}</nav></>}
 <nav className="omh-mobile-tabs" aria-label="Mobile main navigation">{tabs.map(([name,href,icon])=>{const active=more?false:href==="/"?path==="/":href===collection?path.startsWith(collection):href==="/watchlist"?path==="/watchlist":href==="/movies"?(path==="/movies"||path.startsWith("/movies/")):href==="/about"?path==="/about":false;return <Link key={name} href={href} prefetch={href==="/movies"||href==="/watchlist"||href===collection?undefined:false} onClick={()=>setMore(false)} aria-current={active?"page":undefined}><span aria-hidden="true">{icon}</span>{name}</Link>})}<button id="omh-mobile-more" type="button" aria-expanded={more} aria-controls={more?"omh-mobile-menu":undefined} onClick={()=>setMore(v=>!v)}><span aria-hidden="true">☰</span>More</button></nav></div>
}
