"use client";

import {useState} from "react";

type Film={title?:string|null;release_year?:number|null;runtime_minutes?:number|null;poster_url?:string|null;genre_1?:string|null;genre_2?:string|null;mpaa_rating?:string|null;production_studio?:string|null};
type Experience={id:string;category:string;title:string;description:string;source_label:string;source_url:string};
const archiveLinks=[
  {title:"Origins of American Animation",url:"https://www.loc.gov/collections/origins-of-american-animation/about-this-collection/",note:"Early animated shorts, 1900–1921."},
  {title:"National Screening Room",url:"https://www.loc.gov/collections/national-screening-room/about-this-collection/",note:"Browse historic films and shorts."},
  {title:"National Archives newsreels",url:"https://www.archives.gov/research/motion-pictures/newsreels",note:"Explore historical newsreel collections; not every item is available online."}
];
const escapeHtml=(value:unknown)=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
function safePoster(value?:string|null){
  if(!value)return "";
  try{const url=new URL(value,window.location.origin);return url.protocol==="https:"||url.origin===window.location.origin?url.href:"";}catch{return "";}
}
export default function HollywoodExperience({film,eventTitle,startsAt,cast=[],experiences=[],experienceError=false}:{film:Film|null|undefined;eventTitle:string;startsAt:string;cast?:string[];experiences?:Experience[];experienceError?:boolean}){
  const [error,setError]=useState("");
  const title=film?.title||"Our feature presentation";
  const year=film?.release_year;
  const details=[year,film?.runtime_minutes?film.runtime_minutes+" min":null,film?.mpaa_rating,[film?.genre_1,film?.genre_2].filter(Boolean).join(" / ")].filter(Boolean).join(" · ");
  const curated=(category:string)=>experiences.filter(e=>e.category===category);
  const show=(categories:string[])=>experiences.filter(e=>categories.includes(e.category)).map(e=><article key={e.id} style={{margin:"12px 0"}}><h4>{e.title}</h4><p>{e.description}</p>{e.source_url.startsWith("https://")&&<a href={e.source_url} target="_blank" rel="noopener noreferrer">{e.source_label} — source</a>}</article>);
  function printProgram(){
    const win=window.open("","_blank");
    if(!win){setError("Your browser blocked the program window. Allow pop-ups and try again.");return;}
    setError("");
    win.opener=null;
    const poster=safePoster(film?.poster_url);
    const date=new Date(startsAt).toLocaleString(undefined,{dateStyle:"long",timeStyle:"short"});
    win.document.open();
    win.document.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapeHtml(title)+' — Movie Night Program</title><style>body{font:17px Georgia,serif;color:#26201d;background:#fff;margin:0;padding:24px}main{max-width:640px;margin:auto;text-align:center;border:3px double #55463e;padding:24px}h1{font-size:34px;margin:14px 0}h2{font-size:21px}img{max-width:180px;max-height:240px;object-fit:contain}p{line-height:1.45}ol{display:inline-block;text-align:left;line-height:1.65}button{padding:10px 18px;margin:0 auto 20px;display:block}hr{border:0;border-top:1px solid #999}@page{margin:12mm}@media print{button{display:none}body{padding:0}main{break-inside:avoid}}</style></head><body><button id="print-program">Print / Save as PDF</button><main><p>OUR MOVIE HOUSE · SOUVENIR PROGRAM</p><hr><p>'+escapeHtml(eventTitle)+'</p><h1>'+escapeHtml(title)+'</h1><p>'+escapeHtml(details)+'</p>'+(poster?'<img alt="Film poster" referrerpolicy="no-referrer" src="'+escapeHtml(poster)+'">':'')+'<p>'+escapeHtml(date)+'</p>'+(film?.production_studio?'<p>Studio: '+escapeHtml(film.production_studio)+'</p>':'')+(cast.length?'<p>Featuring '+escapeHtml(cast.join(', '))+'</p>':'')+'<hr><h2>Suggested evening program</h2><ol><li>Welcome and optional vintage short</li><li>Introduction to the feature</li><li>Feature presentation</li><li>Optional discussion and trivia</li></ol><hr><p>Celebrate classic cinema. Make memories together.</p></main></body></html>');
    win.document.close();
    win.document.getElementById("print-program")?.addEventListener("click",()=>win.print());
  }
  const query=encodeURIComponent(title+(year?" "+year:""));
  return <details className="omh-event-section omh-beyond-screen">
    <summary>The Hollywood Experience <small className="detail-muted">Optional</small></summary>
    <p>Make your movie night feel like an evening at a classic theater. Choose only what your guests would enjoy.</p>{experienceError&&<p role="status">Film-specific history is temporarily unavailable; general archive links remain available.</p>}
    <details><summary>Vintage cartoons, shorts &amp; newsreels</summary>{show(["preshow"])}<p>Choose a short before the feature. These are archival collections, not verified original pairings with this film.</p><ul>{archiveLinks.map(a=><li key={a.url}><a href={a.url} target="_blank" rel="noopener noreferrer">{a.title}</a> — {a.note}</li>)}</ul><p className="detail-muted">Preview material for age suitability and check each item's access and usage terms.</p></details>
    <details><summary>Printable souvenir program</summary><p>Includes the feature, available poster and film details, date, available cast and a suggested evening schedule. No guest names, address or invitations are included.</p><button type="button" className="button-secondary" onClick={printProgram}>Open printable program</button>{error&&<p role="alert">{error}</p>}</details>
    <details><summary>Hollywood soundtracks &amp; period music</summary>{show(["music"])}<p>Explore historic recordings to set the mood. These are archive recordings, not necessarily the original film soundtrack.</p><a href="https://www.loc.gov/collections/national-jukebox/about-this-collection/" target="_blank" rel="noopener noreferrer">Library of Congress National Jukebox</a></details>
    <details><summary>Release-era newspapers &amp; premiere research</summary>{show(["release","archive"])}<p>Explore original advertisements, reviews and historical context{year?" around "+year:""}. Ticket prices are shown only when supported by verified records.</p><a href={"https://www.loc.gov/collections/chronicling-america/?q="+query} target="_blank" rel="noopener noreferrer">Search historic newspapers for this film</a></details>
    <details><summary>The Director's Chair</summary>{show(["director"])}<p>Suggested spoiler-free host introduction: Welcome to our screening of {title}{year?" ("+year+")":""}. As we watch, notice the performances, visual storytelling and the choices that make this film distinctive. We'll share our thoughts afterward.</p>{!curated("director").length&&<p className="detail-muted">A film-specific introduction has not yet been curated.</p>}</details>
    <details><summary>Hollywood Then and Now — locations</summary>{show(["location"])}{!curated("location").length&&<p className="detail-muted">No verified location notes yet.</p>}<p className="detail-muted">Story settings are distinguished from production locations. Present-day comparisons are added only when verified.</p></details>
  </details>;
}
