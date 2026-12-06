"use client";
import {useState,useEffect,useRef,type FormEvent} from "react";
import {findPermissionPeople,getPermissionRecords,savePermissionCandidate,savePermissionReview} from "./permission-actions";

type RecordRow={id:string;person_id:string|null;movie_id:string|null;fair_use_assessment?:Record<string,string>;source_url:string;creator:string;status:string;notes:string;created_at:string;name:string};
type Person={id:string;name:string;birth_year:number|null};
const statuses=[["permission_pending","Permission pending"],["written_permission","Written permission received"],["fair_use_review","Fair use — review required"],["restricted","Restricted — do not publish"]];
const decisions=[["pending","Awaiting decision"],["permission","Request permission"],["alternative","Find an alternative"],["reject","Reject candidate"],["publication_review","Ready for publication review (not public)"]];
const descriptions:Record<string,string>={permission_pending:"Find or request permission before publication.",written_permission:"Record the authorization and any conditions. This does not publish the image.",fair_use_review:"Record the individual legal rationale; review before publication.",restricted:"Keep for reference only."};
export default function PermissionPanel({initialRows,initialError}:{initialRows:RecordRow[];initialError:boolean}){
 const [rows,setRows]=useState(initialRows),[filter,setFilter]=useState("all"),[search,setSearch]=useState(""),[addOpen,setAddOpen]=useState(false),[kind,setKind]=useState<"person"|"movie">("movie"),[typeFilter,setTypeFilter]=useState("all"),[personQuery,setPersonQuery]=useState(""),[selected,setSelected]=useState<Person|null>(null),[matches,setMatches]=useState<Person[]>([]),[searching,setSearching]=useState(false),[lookupError,setLookupError]=useState(""),[busy,setBusy]=useState(""),[notice,setNotice]=useState<{ok:boolean;message:string}|null>(initialError?{ok:false,message:"Permission records could not be loaded. Use Reload records to retry."}:null);
 const lock=useRef(false),queueRef=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{const openQueue=()=>{if(window.location.hash==="#photo-permissions"&&queueRef.current)queueRef.current.open=true;};openQueue();window.addEventListener("hashchange",openQueue);return ()=>window.removeEventListener("hashchange",openQueue);},[]);
 useEffect(()=>{
  let cancelled=false;
  if(selected||personQuery.trim().length<2){setMatches([]);setSearching(false);return;}
  setSearching(true);setLookupError("");
  const timer=setTimeout(()=>{findPermissionPeople(personQuery,kind).then(result=>{if(!cancelled)setMatches(result);}).catch(()=>{if(!cancelled)setLookupError("Person search unavailable. Try again.");}).finally(()=>{if(!cancelled)setSearching(false);});},300);
  return ()=>{cancelled=true;clearTimeout(timer);};
 },[personQuery,selected,kind]);
 async function run(key:string,job:()=>Promise<void>){
  if(lock.current)return;lock.current=true;setBusy(key);setNotice(null);
  try{await job();}catch{setNotice({ok:false,message:"The operation could not be completed. Try again or sign in again."});}finally{lock.current=false;setBusy("");}
 }
 async function add(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const form=e.currentTarget;const f=new FormData(form);if(!selected)return;f.set("person",selected.id);f.set("kind",kind);
  await run("add",async()=>{const result=await savePermissionCandidate(f);setNotice({ok:result.ok,message:result.message});if(result.ok&&result.row){setRows(prev=>[result.row as RecordRow,...prev].slice(0,100));form.reset();setSelected(null);setPersonQuery("");setFilter("all");setTypeFilter("all");setSearch("");setAddOpen(false);}});
 }
 async function update(e:FormEvent<HTMLFormElement>,id:string){
  e.preventDefault();const f=new FormData(e.currentTarget);
  await run(id,async()=>{const result=await savePermissionReview(f);setNotice({ok:result.ok,message:result.message});if(result.ok&&result.row){const saved=result.row;setRows(prev=>prev.map(r=>r.id===id?{...r,...saved}:r));}});
 }
 const filtered=rows.filter(r=>(typeFilter==="all"||(r.movie_id?"movie":"person")===typeFilter)&&(filter==="all"||r.status===filter)&&r.name.toLowerCase().includes(search.trim().toLowerCase()));
 return <details ref={queueRef} id="photo-permissions" className="account-card" style={{marginTop:18,scrollMarginTop:80}}>
 <summary style={{cursor:"pointer",fontWeight:700}}>Poster &amp; photo permissions and fair-use review ({rows.length})</summary>
 <p>Use this for posters and portraits without established reuse rights. Start with freely licensed alternatives. Assess each work individually using the checklist below. A completed assessment does not authorize publication; seek legal review where appropriate. Nothing in this queue is automatically published.</p>
 <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:12}}><button type="button" className="button-primary" disabled={!!busy} onClick={()=>setAddOpen(v=>!v)}>{addOpen?"Close candidate form":"+ Add candidate"}</button><button type="button" className="button-secondary" disabled={!!busy} onClick={()=>run("reload",async()=>{const r=await getPermissionRecords();if(r.error){setNotice({ok:false,message:"Could not reload records."});return;}setRows(r.rows);setNotice({ok:true,message:"Records updated."});})}>{busy==="reload"?"Loading…":"Reload records"}</button></div>
 {notice&&<p role={notice.ok?"status":"alert"} aria-live="polite" style={{fontWeight:600}}>{notice.message}</p>}
 {addOpen&&<form onSubmit={add} className="account-card account-form"><h3>Add an unpublished image</h3>
 <label>Image type<select value={kind} onChange={e=>{setKind(e.target.value==="movie"?"movie":"person");setSelected(null);setPersonQuery("");setMatches([]);}}><option value="movie">Movie poster</option><option value="person">Person photograph</option></select></label><label>Find {kind==="movie"?"a movie":"a person"}<input value={personQuery} onChange={e=>{setPersonQuery(e.target.value);setSelected(null);}} placeholder="Type a name…" maxLength={180} autoComplete="off" disabled={!!busy}/></label>
 {selected?<p>Selected: <strong>{selected.name}</strong>{selected.birth_year?" ("+selected.birth_year+")":""}</p>:<div aria-live="polite">{searching?"Searching…":lookupError|| (personQuery.trim().length>=2&&!matches.length?"No matches found.":"")}{!searching&&matches.map(p=><button key={p.id} type="button" className="button-secondary" style={{margin:"4px"}} onClick={()=>{setSelected(p);setPersonQuery(p.name);}}>{p.name}{p.birth_year?" ("+p.birth_year+")":""}</button>)}</div>}
 <label>Source page (HTTPS)<input name="source" type="url" required maxLength={2000} placeholder="https://…"/></label>
 <label>Artist / photographer / rights holder<input name="creator" required maxLength={500}/></label>
 <label>Notes (optional)<textarea name="notes" maxLength={8000} placeholder="Where the image came from, what permission is needed…"/></label>
 <button type="submit" className="button-primary" disabled={!selected||!!busy}>{busy==="add"?"Saving…":"Save candidate — not public"}</button></form>}
 <div className="account-form" style={{marginTop:16}}><label>Find a permission record<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name"/></label><label>Image type<select value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}><option value="all">All images</option><option value="movie">Movie posters</option><option value="person">Person photographs</option></select></label><label>Show status<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All statuses</option>{statuses.map(([value,label])=><option key={value} value={value}>{label} ({rows.filter(r=>r.status===value).length})</option>)}</select></label></div>
 <p className="detail-muted">{filtered.length} of {rows.length} records shown (latest 100).</p>
 {!filtered.length&&<p>No matching permission records.</p>}
 {filtered.map(r=><details key={r.id} className="account-card" style={{marginTop:10}}><summary style={{cursor:"pointer"}}><strong>{r.name}</strong> ({r.movie_id?"Poster":"Portrait"}) — {statuses.find(([s])=>s===r.status)?.[1]??r.status}</summary><p>{r.creator} · <a href={r.source_url} target="_blank" rel="noopener noreferrer">Open source ↗</a></p>
 <p className="detail-muted">{descriptions[r.status]}</p>{r.fair_use_assessment?.reviewer&&<div style={{padding:"10px 12px",border:"1px solid var(--border)",borderRadius:6,margin:"8px 0"}}><strong>Research recommendation</strong><p>{r.fair_use_assessment.reviewer}</p><p className="detail-muted">Decision: {decisions.find(([value])=>value===(r.fair_use_assessment?.decision??"pending"))?.[1]??"Awaiting decision"}</p></div>}
 <form onSubmit={e=>update(e,r.id)} className="account-form"><input type="hidden" name="id" value={r.id}/>
 <label>What should happen next?<select name="decision" defaultValue={r.fair_use_assessment?.decision??"pending"}>{decisions.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><p className="detail-muted">Saving a decision never publishes an image or sends a permission request. Publication still requires a checked image file and an authorized decision.</p><label>Rights status<select name="status" defaultValue={r.status}>{statuses.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
 <label>Permission or review notes<textarea name="notes" maxLength={8000} defaultValue={r.notes}/></label>
 <details open={r.status==="fair_use_review"}><summary>Individual fair-use assessment</summary><p className="detail-muted">Consider the U.S. Copyright Office's <a href="https://www.copyright.gov/fair-use/more-info.html" target="_blank" rel="noopener noreferrer">four factors</a>. No factor or thumbnail size guarantees fair use. Record both supporting and adverse facts.</p>
 {([["alternatives","Free alternatives checked","Record specific sources and why available alternatives are inadequate."],["purpose","1. Purpose and character","What commentary or historical explanation needs this specific image? Address commercial and noncommercial context."],["nature","2. Nature of the work","Creative artwork or documentary image? Published or unpublished?"],["amount","3. Amount and necessity","Why is the whole image needed? Proposed source-file dimensions (target no more than 300 pixels wide and no more than needed)."],["market","4. Market effect","Assess possible substitution for licensed reproductions and existing or potential licensing markets."],["rights_holder","Creator, rights holder and credit","Record verified names, uncertainty, rights and credit terms."],["reviewer","Reviewer and decision","Record review date, decision, conditions and legal advice if obtained. Do not mark permission received unless documented."]] as const).map(([key,label,hint])=><label key={key}>{label}<textarea name={key} maxLength={1800} rows={3} defaultValue={r.fair_use_assessment?.[key]??""} placeholder={hint}/></label>)}
 <p className="detail-muted">{["alternatives","purpose","nature","amount","market","rights_holder","reviewer"].filter(key=>r.fair_use_assessment?.[key]?.trim()).length} of 7 assessment sections recorded. This is a documentation indicator only.</p></details><button className="button-secondary" disabled={!!busy}>{busy===r.id?"Saving…":"Save review"}</button></form>
 </details>)}
 </details>;
}
