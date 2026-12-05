"use client";

import Link from "next/link";
import {useEffect,useId,useRef,useState,type ReactNode} from "react";

/** One horizontal, non-autoplaying shelf for recently added movies. */
export default function RecentFilmsCarousel({children}:{children:ReactNode}){
 const track=useRef<HTMLDivElement>(null);
 const id=useId();
 const [edges,setEdges]=useState({start:true,end:true});
 function measure(){
  const el=track.current;if(!el)return;
  const next={start:el.scrollLeft<=2,end:el.scrollLeft+el.clientWidth>=el.scrollWidth-2};
  setEdges(old=>old.start===next.start&&old.end===next.end?old:next);
 }
 useEffect(()=>{
  const el=track.current;if(!el)return;
  measure();
  const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(measure):null;
  observer?.observe(el);
  if(el.firstElementChild)observer?.observe(el.firstElementChild);
  window.addEventListener("resize",measure);
  return ()=>{observer?.disconnect();window.removeEventListener("resize",measure);};
 },[children]);
 function move(direction:-1|1){
  const el=track.current,card=el?.querySelector<HTMLElement>(".omh-shelf-card");
  if(!el||!card)return;
  const step=card.nextElementSibling instanceof HTMLElement?card.nextElementSibling.offsetLeft-card.offsetLeft:card.offsetWidth;
  el.scrollBy({left:direction*Math.max(1,step),behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
 }
 return <section className="omh-dashboard-section omh-recent-carousel" aria-labelledby={id+"-heading"}>
  <div className="omh-section-heading omh-recent-heading">
   <h2 id={id+"-heading"}>Recently added movies</h2>
   <div className="omh-recent-actions">
    <Link href="/movies" className="button-secondary">Movie Catalog →</Link>
    <div className="omh-recent-controls" role="group" aria-label="Recently added movie carousel controls">
     <button type="button" className="button-secondary" aria-label="Previous movies" aria-controls={id} disabled={edges.start} onClick={()=>move(-1)}>‹</button>
     <button type="button" className="button-secondary" aria-label="Next movies" aria-controls={id} disabled={edges.end} onClick={()=>move(1)}>›</button>
    </div>
   </div>
  </div>
  <div ref={track} id={id} className="omh-recent-track" role="region" aria-label="Recently added movies, horizontal carousel" tabIndex={0} onScroll={measure}>{children}</div>
  <style>{`
   #omh-page-content .omh-recent-carousel{min-width:0;max-width:100%}
   #omh-page-content .omh-recent-heading{gap:8px}
   #omh-page-content .omh-recent-actions{display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-width:0;max-width:100%}
   #omh-page-content .omh-recent-controls{display:flex;gap:4px;align-items:center}
   #omh-page-content .omh-recent-controls button{min-width:44px;min-height:44px;padding:4px 12px;font-size:1.4rem;line-height:1}
   #omh-page-content .omh-recent-controls button:disabled{opacity:.45;cursor:default}
   #omh-page-content .omh-recent-track{position:relative;min-width:0;max-width:100%;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;scrollbar-width:thin;padding:4px 2px 10px}
   #omh-page-content .omh-recent-track:focus-visible{outline:2px solid var(--burgundy);outline-offset:2px}
   #omh-page-content .omh-recent-track>.omh-film-shelf{display:flex;position:relative;width:max-content;min-width:100%;gap:12px;margin:0;align-items:stretch}
   #omh-page-content .omh-recent-track .omh-shelf-card{flex:0 0 clamp(132px,24vw,200px);width:clamp(132px,24vw,200px);min-width:0;scroll-snap-align:start}
   #omh-page-content .omh-recent-track .omh-shelf-card h3{overflow-wrap:anywhere}
   @media(max-width:600px){#omh-page-content .omh-recent-track .omh-shelf-card{flex-basis:clamp(132px,40vw,180px);width:clamp(132px,40vw,180px)}}
  `}</style>
 </section>;
}
