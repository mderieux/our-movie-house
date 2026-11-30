"use client";
import Link from "next/link";
import {useState} from "react";

type FileCandidate={filename:string;url:string;preview?:string;source?:string;license?:string;author?:string;credit?:string;restrictions?:string;description?:string;date?:string};
type Person={id:string;name:string;year:number|null;existing:boolean;label?:string;desc?:string;birth?:number[];death?:number[]};
type Candidate=Person&{files:FileCandidate[]};
type Exception=Person&{reason:string};
type Result={offset:number;batchSize:number;kind:string;scanned:number;matched:number;candidates:Candidate[];exceptions:Exception[]};
function safeUrl(value:string|undefined,host:string,prefix:string){
 try{const u=new URL(value??"");return u.protocol==="https:"&&u.hostname===host&&!u.username&&!u.password&&u.pathname.startsWith(prefix)?u.href:undefined;}catch{return undefined;}
}
function reviewUrl(kind:string,id:string,file?:string){return "/admin/wikidata/images?"+new URLSearchParams({kind,filter:"unresolved",id,...(file?{file}:{})});}
export default function PortraitDiscovery({kind}:{kind:"movie"|"person"}){
 const movie=kind==="movie";const noun=movie?"posters":"portraits";
 const [result,setResult]=useState<Result|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 async function scan(offset:number){
  if(busy)return;
  setBusy(true);setError("");setResult(null);
  try{
   const response=await fetch("/api/portrait-audit-preview?"+new URLSearchParams({offset:String(offset),kind}),{credentials:"same-origin",cache:"no-store"});
   if(!response.ok)throw Error(response.status===401?"Your session has expired. Sign in again.":response.status===403?"Administrator access is required.":"Discovery is temporarily unavailable. Try again.");
   const data=await response.json() as Result;
   if(!Array.isArray(data.candidates)||!Array.isArray(data.exceptions)||!Number.isInteger(data.scanned))throw Error("Unexpected discovery response.");
   setResult(data);
  }catch(e){setError(e instanceof Error?e.message:"Discovery failed.");}finally{setBusy(false);}
 }
 return <section className="account-card" style={{marginBottom:24}}>
  <h2>Experimental {movie?"movie poster":"portrait"} discovery</h2>
  <p>Search up to {movie?20:50} unresolved {movie?"films":"people"} for potential Wikimedia {noun}. {movie&&"Only dedicated poster claims with matching film title and release year are used; stills are excluded from automatic suggestions."} Candidate matches and reported licenses are evidence for manual review, not verified identities or reuse permissions. Nothing is saved automatically.</p>
  <button type="button" className="button-primary" onClick={()=>scan(0)} disabled={busy}>{busy?"Searching sources…":"Scan unresolved "+noun}</button>
  {busy&&<p role="status">Retrieving candidate images and source information…</p>}
  {error&&<p role="alert">{error}</p>}
  {result&&<div aria-live="polite" style={{marginTop:20}}>
   <p><strong>{result.scanned}</strong> scanned · <strong>{result.matched}</strong> identity checks passed · <strong>{result.candidates.length}</strong> {movie?"films":"people"} with candidate files</p>
   {result.candidates.map(person=><article className="account-card" key={person.id} style={{marginTop:16}}>
    <h3>{person.name} {person.year?"("+person.year+")":""}</h3>
    <p>{person.desc||"No source description"} · {person.existing?"Existing image present":movie?"No current poster":"No current photograph"}</p>
    <div className="omh-community-grid">{person.files.map(file=>{
      const preview=safeUrl(file.preview,"upload.wikimedia.org","/wikipedia/commons/")??safeUrl(file.url,"upload.wikimedia.org","/wikipedia/commons/");
      const source=safeUrl(file.source,"commons.wikimedia.org","/wiki/");
      return <div key={file.filename} className="account-card">
       {preview&&<img src={preview} alt={"Candidate "+(movie?"poster":"portrait")+" for "+person.name} loading="lazy" decoding="async" style={{width:"100%",height:180,objectFit:"contain"}}/>}
       <p><strong>{file.filename}</strong></p><p>Reported license: {file.license||"Unknown"}<br/>Creator: {file.author||"Not recorded"}</p>
       {file.restrictions&&<p>Restrictions: {file.restrictions}</p>}
       {source&&<p><a href={source} target="_blank" rel="noopener noreferrer">Original Commons source ↗</a></p>}
       <Link href={reviewUrl(kind,person.id,file.filename)} className="button-secondary">Review and approve if eligible →</Link>
      </div>;
    })}</div>
   </article>)}
   {!result.candidates.length&&<p>No candidate files returned for this batch.</p>}
   {!!result.exceptions.length&&<details style={{marginTop:16}}><summary>Unresolved {movie?"films":"people"} ({result.exceptions.length})</summary>{result.exceptions.map(person=><p key={person.id}><Link href={reviewUrl(kind,person.id)}>{person.name}</Link> — {person.reason}</p>)}</details>}
   {result.scanned===result.batchSize&&<button className="button-secondary" type="button" disabled={busy} onClick={()=>scan(result.offset+result.batchSize)}>Scan next {result.batchSize}</button>}
   <p className="detail-muted">Restart the scan after approving images; the unresolved list will have changed.</p>
  </div>}
 </section>;
}
