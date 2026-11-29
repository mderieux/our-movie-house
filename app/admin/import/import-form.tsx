"use client";
import {useActionState,useState,useMemo} from "react";
import {columns,parseMovieCsv} from "./csv";
import {importMovies} from "./actions";
type Existing={title:string;release_year:number|null};
export default function ImportForm({existing}:{existing:Existing[]}){
 const [csv,setCsv]=useState("");const [checked,setChecked]=useState(false);const [fileError,setFileError]=useState("");
 const [state,action,pending]=useActionState(importMovies,{message:"",ok:false});
 const parsed=useMemo(()=>parseMovieCsv(csv),[csv]);const duplicates=parsed.rows.filter(r=>existing.some(m=>m.title.trim().toLowerCase()===r.title.toLowerCase()&&(m.release_year===r.release_year||m.release_year===null)));
 const ready=csv.trim()&&parsed.errors.length===0&&duplicates.length===0;
 return <form action={action} className="account-card account-form"><label>Upload a CSV file<input type="file" accept=".csv,text/csv" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;setChecked(false);if(f.size>800000){setFileError("File too large.");return;}try{const t=await f.text();setCsv(t);setFileError("");}catch{setFileError("Unable to read file.");}}}/></label>
 <label>CSV data<textarea name="csv" rows={10} value={csv} onChange={e=>{setCsv(e.target.value);setChecked(false);setFileError("");}} maxLength={200000} placeholder={columns.join(",")}/></label>{fileError&&<p role="alert">{fileError}</p>}
 {csv.trim()&&<><h2>Import preview</h2><p>{parsed.rows.length} parsed films · {parsed.errors.length} validation issues · {duplicates.length} existing matches</p>{parsed.errors.map((e,i)=><p key={i} role="alert">{e}</p>)}{duplicates.map((r,i)=><p key={i} role="alert">Existing match: {r.title} ({r.release_year})</p>)}<div style={{overflowX:"auto"}}><table className="omh-admin-table"><thead><tr>{columns.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{parsed.rows.map((r,i)=><tr key={i}><td>{r.title}</td><td>{r.release_year}</td><td>{r.runtime_minutes??"—"}</td><td>{r.genre_1??"—"}</td><td>{r.genre_2??"—"}</td></tr>)}</tbody></table></div></>}
 <label style={{display:"flex",gap:8,alignItems:"center"}}><input name="confirm" type="checkbox" value="yes" checked={checked} disabled={!ready||pending||Boolean(fileError)} onChange={e=>setChecked(e.target.checked)}/>I reviewed the preview and want to publish these new films.</label><button className="button-primary" disabled={!ready||!checked||pending||Boolean(fileError)} type="submit">{pending?"Importing…":"Import new movies"}</button>{state.message&&<p role={state.ok?"status":"alert"}>{state.message}</p>}</form>;
}
