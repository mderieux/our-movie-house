"use client";
import {useEffect,useState} from "react";
type View="auto"|"mobile"|"desktop";
const key="omh-site-view";
function apply(view:View){document.documentElement.dataset.omhView=view;}
export default function ViewSwitch(){
 const [view,setView]=useState<View>("auto");
 useEffect(()=>{let saved:string|null=null;try{saved=localStorage.getItem(key)}catch{}const next=saved==="mobile"||saved==="desktop"?saved:"auto";setView(next);apply(next);},[]);
 function change(next:View){setView(next);apply(next);try{localStorage.setItem(key,next)}catch{}}
 return <label className="omh-view-switch"><span>Site view</span><select aria-label="Switch website view" value={view} onChange={e=>change(e.target.value as View)}><option value="auto">Automatic</option><option value="mobile">Mobile</option><option value="desktop">Desktop</option></select></label>;
}
