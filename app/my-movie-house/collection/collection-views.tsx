"use client";
import Link from "next/link";
import CatalogImage from "../../components/catalog-image";
import {useEffect,useRef,useState,useTransition} from "react";
import {useRouter} from "next/navigation";
import {ownershipFormats} from "../../lib/ownership";
import type {ReactNode,KeyboardEvent,FormEvent} from "react";

type View="carousel"|"grid"|"list";
type Item={id:string;title:string;year:number|null;formats:string[];copies:number;poster:string|null;rating:number|null;detailHref:string;manageHref:string};
type Props={mode:"owned"|"check";detail:boolean;items:Item[];children:ReactNode};
const viewNames:Record<View,string>={list:"Quick List",carousel:"Carousel",grid:"Poster grid"};
const stored=(key:string)=>{try{return localStorage.getItem(key)}catch{return null}};
const save=(key:string,value:string)=>{try{localStorage.setItem(key,value)}catch{}};
function FilmInfo({item}:{item:Item}){
 return <><h3>{item.title}{item.year?" ("+item.year+")":""}</h3><p className={"omh-owned-status "+(item.copies>0?"is-owned":"not-owned")}>{item.copies>0?"Owned · "+item.copies+" "+(item.copies===1?"copy":"copies"):"No ownership recorded"}</p><div className="omh-format-tags">{item.formats.map(f=><span key={f}>{f}</span>)}</div>{item.rating!==null&&<p className="omh-cover-rating">Your rating: {item.rating.toFixed(3)} / 10</p>}</>;
}
export default function CollectionViews({mode,detail,items,children}:Props){
 const [view,setView]=useState<View>("list");
 const [sound,setSound]=useState(false),[vibration,setVibration]=useState(false),[canVibrate,setCanVibrate]=useState(false),[canSound,setCanSound]=useState(false),[active,setActive]=useState(0);
 const track=useRef<HTMLDivElement>(null),activeRef=useRef(0),audio=useRef<AudioContext|null>(null),armed=useRef(false),lastTick=useRef(0),settle=useRef<ReturnType<typeof setTimeout>|null>(null),frame=useRef<number|null>(null);
 const viewKey="omh-collection-view-v2-"+mode;
 useEffect(()=>{
  const pref=stored(viewKey);if(pref==="carousel"||pref==="grid"||pref==="list")setView(pref);
  setSound(stored("omh-cover-sound")==="1");setVibration(stored("omh-cover-vibration")==="1");
  setCanSound(typeof window.AudioContext==="function");setCanVibrate(typeof navigator.vibrate==="function");
  return ()=>{if(settle.current!==null)clearTimeout(settle.current);if(frame.current!==null)cancelAnimationFrame(frame.current);if(audio.current){void audio.current.close().catch(()=>{});audio.current=null;}};
 },[viewKey]);
 function unlock(enabled=sound){
  if(!enabled||typeof window.AudioContext!=="function")return;
  try{if(!audio.current)audio.current=new AudioContext();if(audio.current.state==="suspended")void audio.current.resume().catch(()=>{});}catch{}
 }
 function tick(){
  const now=performance.now();if(now-lastTick.current<70)return;lastTick.current=now;
  const ctx=audio.current;
  if(sound&&ctx?.state==="running"){
   try{const oscillator=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;oscillator.type="triangle";oscillator.frequency.setValueAtTime(900,t);oscillator.frequency.exponentialRampToValueAtTime(360,t+0.035);gain.gain.setValueAtTime(0.045,t);gain.gain.exponentialRampToValueAtTime(0.001,t+0.045);oscillator.connect(gain);gain.connect(ctx.destination);oscillator.start(t);oscillator.stop(t+0.05);}catch{}
  }
  if(vibration&&typeof navigator.vibrate==="function"){try{navigator.vibrate(8)}catch{}}
 }
 function arm(){armed.current=true;unlock();if(settle.current!==null)clearTimeout(settle.current);settle.current=setTimeout(()=>{armed.current=false},300);}
 function onScroll(){
  if(frame.current!==null)return;
  frame.current=requestAnimationFrame(()=>{
   frame.current=null;const el=track.current;if(!el)return;
   const center=el.getBoundingClientRect().left+el.clientWidth/2;
   let nearest=0,dist=Infinity;
   Array.from(el.children).forEach((child,i)=>{const box=child.getBoundingClientRect();const d=Math.abs(box.left+box.width/2-center);if(d<dist){nearest=i;dist=d;}});
   if(nearest!==activeRef.current){activeRef.current=nearest;setActive(nearest);if(armed.current)tick();}
   if(armed.current){if(settle.current!==null)clearTimeout(settle.current);settle.current=setTimeout(()=>{armed.current=false},180);}
  });
 }
 function go(index:number){
  const el=track.current,slide=el?.children[index] as HTMLElement|undefined;if(!el||!slide)return;
  arm();const a=el.getBoundingClientRect(),b=slide.getBoundingClientRect();
  el.scrollTo({left:el.scrollLeft+b.left+b.width/2-a.left-el.clientWidth/2,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
 }
 function onKey(e:KeyboardEvent<HTMLDivElement>){
  if(e.target!==e.currentTarget)return;
  if(["ArrowLeft","ArrowRight","Home","End"].includes(e.key)){
   e.preventDefault();go(e.key==="Home"?0:e.key==="End"?items.length-1:Math.max(0,Math.min(items.length-1,activeRef.current+(e.key==="ArrowRight"?1:-1))));
  }
 }
 function change(next:View){if(next===view)return;setView(next);save(viewKey,next);armed.current=false;activeRef.current=0;setActive(0);}
 if(detail||!items.length)return <>{children}</>;
 const selected=items[Math.min(active,items.length-1)];
 return <div className="omh-collection-views">
  <div className="omh-view-options" role="group" aria-label="Collection display">{(Object.keys(viewNames) as View[]).map(v=><button key={v} type="button" aria-pressed={v===view} onClick={()=>change(v)}>{viewNames[v]}</button>)}</div>
  {view==="list"?children:view==="grid"?<div className="omh-collection-poster-grid">{items.map(item=><article key={item.id} className="account-card"><Link href={item.detailHref} aria-label={"Open "+item.title}><CatalogImage src={item.poster} alt={item.title+" poster"} width={180} height={270} loading="lazy"/></Link><FilmInfo item={item}/><Link className="button-secondary" href={item.manageHref}>{item.copies?"Manage formats":"Add format"}</Link></article>)}</div>:<>
   <div className="omh-cover-settings">
    {canSound&&<label><input type="checkbox" checked={sound} onChange={e=>{const value=e.target.checked;setSound(value);save("omh-cover-sound",value?"1":"0");if(value)unlock(true);}}/> Click sound</label>}
    {canVibrate&&<label><input type="checkbox" checked={vibration} onChange={e=>{setVibration(e.target.checked);save("omh-cover-vibration",e.target.checked?"1":"0");}}/> Vibration</label>}
   </div>
   <p className="detail-muted omh-cover-instruction">Swipe posters, or use the arrow buttons. Tap the centered poster to open it.</p>
   <div className="omh-cover-track" ref={track} tabIndex={0} role="region" aria-label="Swipeable movie posters" onPointerDown={arm} onWheel={arm} onScroll={onScroll} onKeyDown={onKey}>
    {items.map((item,i)=><div className="omh-cover-slide" key={item.id} data-position={i===active?"center":i<active?"left":"right"}>
     <Link href={item.detailHref} aria-label={i===active?"Open "+item.title:"Center "+item.title} aria-current={i===active?"true":undefined} tabIndex={i===active?0:-1} onClick={e=>{if(i!==activeRef.current&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();go(i);}}}><CatalogImage src={item.poster} alt={item.title+" poster"} width={220} height={330} loading={i<3?"eager":"lazy"}/></Link>
    </div>)}
   </div>
   <div className="omh-cover-controls">
    <button type="button" aria-label="Previous poster" disabled={active===0} onClick={()=>go(activeRef.current-1)}>‹</button><span>{active+1} / {items.length}</span><button type="button" aria-label="Next poster" disabled={active>=items.length-1} onClick={()=>go(activeRef.current+1)}>›</button>
   </div>
   <article className="omh-cover-info account-card"><div aria-live="polite" aria-atomic="true"><FilmInfo item={selected}/></div><Link className="button-secondary" href={selected.manageHref}>{selected.copies?"Manage owned formats":"Add owned format"}</Link></article>
  </>}
 </div>;
}

type SearchProps={q:string;format:string;mode:"owned"|"check";family:string};
const collectionPath="/my-movie-house/collection";
export function OwnershipSearch({q,format,mode,family}:SearchProps){
 const router=useRouter(),form=useRef<HTMLFormElement>(null),input=useRef<HTMLInputElement>(null),select=useRef<HTMLSelectElement>(null);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null),lastRequest=useRef("");
 const [pending,startTransition]=useTransition(),[typing,setTyping]=useState(false);
 useEffect(()=>{if(input.current&&document.activeElement!==input.current&&timer.current===null&&!pending)input.current.value=q;},[q,pending]);
 useEffect(()=>{if(select.current&&timer.current===null&&!pending)select.current.value=format;},[format,pending]);
 useEffect(()=>()=>{if(timer.current!==null)clearTimeout(timer.current);},[]);
 function navigate(){
  if(timer.current!==null){clearTimeout(timer.current);timer.current=null;}
  setTyping(false);if(!form.current)return;
  const data=new FormData(form.current),query=String(data.get("q")??"").trim().slice(0,200),fmt=String(data.get("format")??"");
  const params=new URLSearchParams({mode});
  if(query)params.set("q",query);if(fmt)params.set("format",fmt);if(family)params.set("family",family);
  const target=collectionPath+"?"+params.toString();
  const current=new URLSearchParams({mode});if(q)current.set("q",q);if(format)current.set("format",format);if(family)current.set("family",family);
  // Compare against the latest request too, so deleting a just-submitted term is not ignored.
  if(target===lastRequest.current&&pending)return;
  lastRequest.current=target;
  if(target===collectionPath+"?"+current.toString()&&!pending&&!window.location.search.includes("film=")&&!window.location.search.includes("page="))return;
  startTransition(()=>router.replace(target,{scroll:false}));
 }
 function schedule(){if(timer.current!==null)clearTimeout(timer.current);setTyping(true);timer.current=setTimeout(navigate,250);}
 function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();navigate();}
 return <form ref={form} method="get" action={collectionPath} onSubmit={submit} className="account-form omh-ownership-search">
  <input type="hidden" name="mode" value={mode}/>{family&&<input type="hidden" name="family" value={family}/>}
  <div><label htmlFor="library-search">Search title, year or digital platform</label><input ref={input} id="library-search" name="q" type="search" placeholder="Movie title or platform (e.g. Vudu)…" autoComplete="off" enterKeyHint="search" defaultValue={q} maxLength={200} onChange={e=>{if(!(e.nativeEvent as InputEvent).isComposing)schedule();}} onCompositionEnd={schedule}/></div>
  <label className="omh-ownership-format-filter">Owned format<select ref={select} name="format" defaultValue={format} onChange={navigate}><option value="">All formats</option>{ownershipFormats.map(f=><option key={f}>{f}</option>)}</select></label>
  <p className="detail-muted" role="status" aria-live="polite" style={{margin:0,minHeight:"1.3em"}}>{typing||pending?"Updating results…":"Results update as you type."}</p>
  <noscript><button className="button-primary" type="submit">Search</button></noscript>
 </form>;
}
