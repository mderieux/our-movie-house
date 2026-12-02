"use client";
import Link from "next/link";
import {featureVisible,type HiddenFeatures} from "../lib/feature-preferences";
import {usePathname} from "next/navigation";
import {useState,useEffect} from "react";
type Item=[string,string,string];
const guestItems:Item[]=[["Feature guide","/guide","?"],["Install app","/install","↓"],["People of Cinema","/people","◎"],["Film history","/timeline","◷"],["Trivia Battle","/trivia","?"]];
const memberGroups:{title:string;items:Item[]}[]=[
 {title:"My Movie House",items:[["My ratings","/profile#profile-ratings","★"],["My Movie House","/my-movie-house","⌂"],["Do I Own It?","/my-movie-house/collection?mode=check","✓"],["Movie diary & lists","/my-movie-house/library","☷"]]},
 {title:"Friends & family",items:[["Friends","/friends","◎"],["Family groups","/families","◎"],["Community","/community","◎"],["Recommendations","/recommendations","★"],["Movie nights","/events","◷"],["Movie of the Month","/movie-of-the-month","☆"],["Movie clubs","/clubs","◎"],["Community lists","/lists","☷"],["Polls","/polls","✓"]]},
 {title:"Discover & explore",items:[["Movie rankings","/rankings","★"],["Pick my movie","/random","↻"],["Seasonal collections","/collections","▤"],["Compare movies","/compare","⇄"],["People of Cinema","/people","◎"],["Timeline","/timeline","◷"],["Awards","/awards","☆"],["Actor & director rankings","/rankings/people","★"]]},
 {title:"Games, learning & extras",items:[["Trivia Battle","/trivia","?"],["Film education","/education","▤"],["Classrooms","/classrooms","▤"],["Viewing challenges","/my-movie-house/challenges","☆"],["People I follow","/my-movie-house/following","◎"],["Achievements","/my-movie-house/achievements","☆"],["Annual recap","/my-movie-house/recap","◷"],["Private movie titles","/my-movie-house/personal-titles","▤"]]},
 {title:"Account & help",items:[["Notifications","/notifications","!"],["Account & settings","/profile","⚙"],["Customize features","/profile/features","⚙"],["Feature guide","/guide","?"],["Install app","/install","↓"],["About","/about","i"]]}
];
export default function MobileNavigation({signedIn,admin,hidden=[]}:{signedIn:boolean;admin:boolean;hidden?:HiddenFeatures}){
 const path=usePathname(),[more,setMore]=useState(false);
 const dismiss=()=>{setMore(false);document.getElementById("omh-mobile-more")?.focus();};
 useEffect(()=>{setMore(false)},[path]);
 useEffect(()=>{if(!more)return;document.querySelector<HTMLElement>("#omh-mobile-menu button")?.focus();const close=(e:KeyboardEvent)=>{if(e.key==="Escape"){setMore(false);document.getElementById("omh-mobile-more")?.focus()}};window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close)},[more]);
 const collection="/my-movie-house/collection";
 const groups=signedIn?memberGroups.map(g=>({...g,items:g.title==="Account & help"&&admin?[...g.items,["Admin","/admin","⚙"] as Item]:g.items})):[{title:"Explore",items:guestItems}];
 const tabs:Item[]=signedIn?[["Home","/","⌂"],["Movies","/movies","▣"],["Collection",collection,"▤"],["Watchlist","/watchlist","♡"]]:[["Home","/","⌂"],["Movies","/movies","▣"],["About","/about","i"],["Join free","/login?next=%2F#auth-register","+"]];
 return <div className="omh-mobile-shell">{more&&<><button className="omh-mobile-shade" aria-label="Close menu" onClick={dismiss}/><nav id="omh-mobile-menu" className="omh-mobile-menu" aria-label="More navigation"><div className="omh-mobile-menu-heading"><strong>Explore Movie House</strong><button type="button" onClick={dismiss}>Close ×</button></div>{groups.map(({title,items})=>{const visible=items.filter(([,href])=>featureVisible(href,hidden));return visible.length?<section key={title} className="omh-menu-group"><h2>{title}</h2><div className="omh-mobile-menu-grid">{visible.map(([name,href,icon])=><Link key={href} href={href} onClick={()=>setMore(false)}><span aria-hidden="true">{icon}</span>{name}</Link>)}</div></section>:null;})}</nav></>}
 <nav className="omh-mobile-tabs" aria-label="Mobile main navigation">{tabs.map(([name,href,icon])=>{const active=more?false:name==="Home"?path==="/":name==="Collection"?path.startsWith(collection):name==="Watchlist"?path==="/watchlist":name==="Movies"?(path==="/movies"||path.startsWith("/movies/")):name==="About"?path==="/about":false;return <Link key={name} href={href} prefetch={name==="Movies"||name==="Watchlist"||name==="Collection"?undefined:false} onClick={()=>setMore(false)} aria-current={active?"page":undefined}><span aria-hidden="true">{icon}</span>{name}</Link>})}<button id="omh-mobile-more" type="button" aria-expanded={more} aria-controls={more?"omh-mobile-menu":undefined} onClick={()=>setMore(v=>!v)}><span aria-hidden="true">☰</span>More</button></nav></div>
}
