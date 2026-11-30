"use client";
import {useId,useState} from "react";
type Film={id:string;title:string;release_year:number|null};
export default function NominationPicker({films}:{films:Film[]}){
 const id=useId(),[q,setQ]=useState(""),[selected,setSelected]=useState("");
 const terms=q.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const matches=films.filter(f=>terms.every(t=>(f.title+" "+(f.release_year??"")).toLowerCase().includes(t)));
 const options=films.filter(f=>f.id===selected||matches.includes(f));
 return <div className="omh-nomination-picker">
  <label htmlFor={id+"-search"}>Find a film to nominate</label>
  <input id={id+"-search"} type="search" value={q} onChange={e=>setQ(e.target.value)} maxLength={120} placeholder="Title or year" autoComplete="off" enterKeyHint="search" onKeyDown={e=>{if(e.key==="Enter")e.preventDefault()}}/>
  <small role="status">{matches.length} matching {matches.length===1?"film":"films"}{selected&&!matches.some(f=>f.id===selected)?" · Previous selection retained":""}</small>
  <label htmlFor={id+"-movie"}>Nominate a film</label>
  <select id={id+"-movie"} name="movie" required value={selected} onChange={e=>setSelected(e.target.value)}><option value="" disabled>Choose film</option>{options.map(f=><option key={f.id} value={f.id}>{f.title} ({f.release_year??"?"})</option>)}</select>
 </div>;
}
