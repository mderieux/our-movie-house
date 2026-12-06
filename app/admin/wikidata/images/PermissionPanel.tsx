"use client";
import {useState,useEffect,useRef,type FormEvent} from "react";
import {findPermissionPeople,getPermissionRecords,savePermissionCandidate,savePermissionReview} from "./permission-actions";

type RecordRow={id:string;person_id:string;source_url:string;creator:string;status:string;notes:string;created_at:string;name:string};
type Person={id:string;name:string;birth_year:number|null};
const statuses=[["permission_pending","Permission pending"],["written_permission","Written permission received"],["fair_use_review","Fair use — review required"],["restricted","Restricted — do not publish"]];
const descriptions:Record<string,string>={permission_pending:"Find or request permission before publication.",written_permission:"Record the authorization and any conditions. This does not publish the image.",fair_use_review:"Record the individual legal rationale; review before publication.",restricted:"Keep for reference only."};
export default function PermissionPanel({initialRows,initialError}:{initialRows:RecordRow[];initialError:boolean}){
 const [rows,setRows]=useState(initialRows),[filter,setFilter]=useState("all"),[search,setSearch]=useState(""),[addOpen,setAddOpen]=useState(false),[personQuery,setPersonQuery]=useState(""),[selected,setSelected]=useState<Person|null>(null),[matches,setMatches]=useState<Person[]>([]),[searching,setSearching]=useState(false),[lookupError,setLookupError]=useState(""),[busy,setBusy]=useState(""),[notice,setNotice]=useState<{ok:boolean;message:string}|null>(initialError?{ok:false,message:"Permission records could not be loaded. Use Reload records to retry."}:null);
 const lock=useRef(false);
 useEffect(()=>{
  let cancelled=false;
  if(selected||personQuery.trim().length<2){setMatches([]);setSearching(false);return;}
  setSearching(true);setLookupError("");
  const timer=setTimeout(()=>{findPermissionPeople(personQuery).then(result=>{if(!cancelled)setMatches(result);}).catch(()=>{if(!cancelled)setLookupError("Person search unavailable. Try again.");}).finally(()=>{if(!cancelled)setSearching(false);});},300);
  return ()=>{cancelled=true;clearTimeout(timer);};
 },[personQuery,selected]);
 async function run(key:string,job:()=>Promise<void>){
  if(lock.current)return;lock.current=true;setBusy(key);setNotice(null);
  try{await job();}catch{setNotice({ok:false,message:"The operation could not be completed. Try again or sign in again."});}finally{lock.current=false;setBusy("");}
 }
 async function add(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const form=e.currentTarget;const f=new FormData(form);if(!selected)return;f.set("person",selected.id);
  await run("add",async()=>{const result=await savePermissionCandidate(f);setNotice({ok:result.ok,message:result.message});if(result.ok&&result.row){setRows(prev=>[result.row as RecordRow,...prev].slice(0,100));form.reset();setSelected(null);setPersonQuery("");setFilter("all");setSearch("");setAddOpen(false);}});
 }
 async function update(e:FormEvent<HTMLFormElement>,id:string){
  e.preventDefault();const f=new FormData(e.currentTarget);
  await run(id,async()=>{const result=await savePermissionReview(f);setNotice({ok:result.ok,message:result.message});if(result.ok&&result.row){const saved=result.row;setRows(prev=>prev.map(r=>r.id===id?{...r,...saved}:r));}});
 }
 const filtered=rows.filter(r=>(filter==="all"||r.status===filter)&&r.name.toLowerCase().includes(search.trim().toLowerCase()));
 return <details id="photo-permissions" className="account-card" style={{marginTop:18,scrollMarginTop:80}}>
 <summary style={{cursor:"pointer",fontWeight:700}}>Photo permissions &amp; fair-use review ({rows.length})</summary>
 <p>Use this for photographs that cannot yet be cleared through Commons. Nothing in this queue is automatically published.</p>
 <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:12}}><button type="button" className="button-primary" disabled={!!busy} onClick={()=>setAddOpen(v=>!v)}>{addOpen?"Close candidate form":"+ Add candidate"}</button><button type="button" className="button-secondary" disabled={!!busy} onClick={()=>run("reload",async()=>{const r=await getPermissionRecords();if(r.error){setNotice({ok:false,message:"Could not reload records."});return;}setRows(r.rows);setNotice({ok:true,message:"Records updated."});})}>{busy==="reload"?"Loading…":"Reload records"}</button></div>
 {notice&&<p role={notice.ok?"status":"alert"} aria-live="polite" style={{fontWeight:600}}>{notice.message}</p>}
 {addOpen&&<form onSubmit={add} className="account-card account-form"><h3>Add an unpublished photograph</h3>
 <label>Find a person<input value={personQuery} onChange={e=>{setPersonQuery(e.target.value);setSelected(null);}} placeholder="Type a name…" maxLength={180} autoComplete="off" disabled={!!busy}/></label>
 {selected?<p>Selected: <strong>{selected.name}</strong>{selected.birth_year?" ("+selected.birth_year+")":""}</p>:<div aria-live="polite">{searching?"Searching…":lookupError|| (personQuery.trim().length>=2&&!matches.length?"No matches found.":"")}{!searching&&matches.map(p=><button key={p.id} type="button" className="button-secondary" style={{margin:"4px"}} onClick={()=>{setSelected(p);setPersonQuery(p.name);}}>{p.name}{p.birth_year?" ("+p.birth_year+")":""}</button>)}</div>}
 <label>Source page (HTTPS)<input name="source" type="url" required maxLength={2000} placeholder="https://…"/></label>
 <label>Photographer / rights holder<input name="creator" required maxLength={500}/></label>
 <label>Notes (optional)<textarea name="notes" maxLength={8000} placeholder="Where the image came from, what permission is needed…"/></label>
 <button type="submit" className="button-primary" disabled={!selected||!!busy}>{busy==="add"?"Saving…":"Save candidate — not public"}</button></form>}
 <div className="account-form" style={{marginTop:16}}><label>Find a permission record<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name"/></label><label>Show status<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All statuses</option>{statuses.map(([value,label])=><option key={value} value={value}>{label} ({rows.filter(r=>r.status===value).length})</option>)}</select></label></div>
 <p className="detail-muted">{filtered.length} of {rows.length} records shown (latest 100).</p>
 {!filtered.length&&<p>No matching permission records.</p>}
 {filtered.map(r=><details key={r.id} className="account-card" style={{marginTop:10}}><summary style={{cursor:"pointer"}}><strong>{r.name}</strong> — {statuses.find(([s])=>s===r.status)?.[1]??r.status}</summary><p>{r.creator} · <a href={r.source_url} target="_blank" rel="noopener noreferrer">Open source ↗</a></p>
 <p className="detail-muted">{descriptions[r.status]}</p>
 <form onSubmit={e=>update(e,r.id)} className="account-form"><input type="hidden" name="id" value={r.id}/>
 <label>Rights status<select name="status" defaultValue={r.status}>{statuses.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
 <label>Permission or review notes<textarea name="notes" maxLength={8000} defaultValue={r.notes}/></label>
 <button className="button-secondary" disabled={!!busy}>{busy===r.id?"Saving…":"Save review"}</button></form>
 </details>)}
 </details>;
}
