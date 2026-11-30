"use client";
import {useState} from "react";
import Link from "next/link";
type RecordRow={id:string;name:string;image:string|null;managed:boolean};
type Status="missing"|"invalid URL"|"loaded"|"load failed"|"timed out";
function probe(raw:string|null):Promise<Status>{
 if(!raw?.trim())return Promise.resolve("missing");
 try{const url=new URL(raw);if(url.protocol!=="https:"||url.username||url.password)return Promise.resolve("invalid URL");}catch{return Promise.resolve("invalid URL");}
 return new Promise(resolve=>{
  const image=new Image();let settled=false;
  function finish(status:Status){if(settled)return;settled=true;clearTimeout(timer);image.onload=null;image.onerror=null;if(status==="timed out")image.removeAttribute("src");resolve(status);}
  const timer=setTimeout(()=>finish("timed out"),10000);
  image.referrerPolicy="no-referrer";
  image.onload=()=>finish(image.naturalWidth>0?"loaded":"load failed");
  image.onerror=()=>finish("load failed");
  image.src=raw;
 });
}
export default function ImageHealth({records,kind}:{records:RecordRow[];kind:"movie"|"person"}){
 const [results,setResults]=useState<Record<string,Status>>({});
 const [busy,setBusy]=useState(false);
 const [onlyIssues,setOnlyIssues]=useState(true);
 async function run(){
  if(busy)return;
  setBusy(true);setResults({});
  try{
   for(let offset=0;offset<records.length;offset+=6){
    const batch=records.slice(offset,offset+6);
    const checked=await Promise.all(batch.map(async record=>[record.id,await probe(record.image)] as const));
    setResults(previous=>({...previous,...Object.fromEntries(checked)}));
   }
  }finally{setBusy(false);}
 }
 const values=Object.values(results),issues=values.filter(x=>x!=="loaded").length;
 return <section className="account-card" style={{marginTop:20,marginBottom:20}}>
  <h2>Image accessibility check</h2>
  <p>Test images in this page of the catalog using your browser. A failed or timed-out request may reflect hotlink protection, network conditions or a temporary source outage. It does not establish copyright status or permanently broken artwork.</p>
  <button className="button-secondary" type="button" onClick={run} disabled={busy||!records.length}>{busy?"Checking images…":"Check "+records.length+" displayed images"}</button>
  {!!values.length&&<><p role="status">{values.length}/{records.length} checked · {values.filter(x=>x==="loaded").length} loaded · {issues} need attention</p><label><input type="checkbox" checked={onlyIssues} onChange={e=>setOnlyIssues(e.target.checked)}/> Show issues only</label>
   {records.filter(r=>results[r.id]&&(!onlyIssues||results[r.id]!=="loaded")).map(r=><div className="omh-list-row" key={r.id}><div><strong>{r.name}</strong><p>{results[r.id]} · {r.managed?"Licensing recorded":"Licensing unresolved"}</p></div><Link className="button-secondary" href={"/admin/wikidata/images?"+new URLSearchParams({kind,id:r.id,filter:"all"})}>Review image →</Link></div>)}
   {!busy&&!issues&&<p>All checked images loaded successfully.</p>}
  </>}
  <p className="detail-muted">Results are temporary and read-only. No catalog records are changed.</p>
 </section>;
}
