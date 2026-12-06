import Link from "next/link";
import type {createClient} from "../../lib/supabase/server";
import {editionLabel,type OwnedEdition} from "../../lib/ownership";

type Group={id:string;name:string};
type Holding={owner_name:string;format:string;edition:string|null;quantity:number};
type SharedTitle={kind:string;film_id:string;copy_count:number;holdings:Holding[]};
type Props={supabase:Awaited<ReturnType<typeof createClient>>;userId:string;movieId:string;groups:Group[];membershipError:boolean};
const copies=(n:number)=>n+" "+(n===1?"copy":"copies");

export default async function MovieOwnership({supabase,userId,movieId,groups,membershipError}:Props){
 const personal=async()=>{
  const editions:OwnedEdition[]=[];
  for(let offset=0;;offset+=250){
   const r=await supabase.from("omh_collection_editions").select("kind,film_id,record_key,edition_id,format,edition,quantity,acquired_on,distributor,barcode,location,notes").eq("user_id",userId).eq("kind","catalog").eq("film_id",movieId).order("format").order("record_key").range(offset,offset+249);
   if(r.error)return {editions:[],failed:true};
   editions.push(...((r.data??[]) as OwnedEdition[]));
   if((r.data??[]).length<250)return {editions,failed:false};
  }
 };
 const [mine,family]=await Promise.all([personal(),Promise.all(groups.map(async group=>{
  const r=await supabase.rpc("omh_family_library_titles",{p_group:group.id,p_catalog_film:movieId,p_exclude_self:true,p_offset:0,p_limit:1,p_query:"",p_format:"",p_owner:null});
  const row=((r.data??[]) as SharedTitle[]).find(v=>v.kind==="catalog"&&v.film_id===movieId);
  return {...group,failed:!!r.error,count:Number(row?.copy_count??0),holdings:row?.holdings??[]};
 }))]);
 const total=mine.editions.reduce((sum,e)=>sum+Number(e.quantity),0);
 const manage="/my-movie-house/collection?mode=check&film="+movieId+"#ownership-results";
 return <section id="movie-ownership" className="account-card" aria-label="Movie ownership" style={{margin:"16px 0",padding:"14px 16px",textAlign:"left"}}>
  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}><h2 style={{fontSize:"1.1rem",margin:0}}>My personal ownership</h2><span className={"omh-owned-status "+(!mine.failed&&total>0?"is-owned":"not-owned")}>{mine.failed?"Unavailable":total>0?"Owned · "+copies(total):"No copies recorded"}</span></div>
  {mine.failed?<p role="alert">Your personal collection could not be loaded. Ownership is not confirmed.</p>:mine.editions.length>0?<div style={{marginTop:8}}>{mine.editions.map(e=><div key={e.record_key} style={{padding:"8px 0",borderBottom:"1px solid var(--border)"}}>
   <div style={{display:"flex",alignItems:"baseline",justifyContent:"space-between",gap:12}}><strong>{e.format}{editionLabel(e.format,e.edition)?" · "+editionLabel(e.format,e.edition):""}</strong><span style={{whiteSpace:"nowrap"}}>{copies(Number(e.quantity))}</span></div>
   {(e.distributor||e.acquired_on||e.barcode||e.location||e.notes)&&<details style={{marginTop:4}}><summary className="detail-muted">Edition details</summary>{e.distributor&&<p>Distributor: {e.distributor}</p>}{e.acquired_on&&<p>Acquired: {e.acquired_on}</p>}{e.barcode&&<p>Barcode: {e.barcode}</p>}{e.location&&<p>Storage: {e.location}</p>}{e.notes&&<p style={{overflowWrap:"anywhere"}}>{e.notes}</p>}</details>}
  </div>)}</div>:<p className="detail-muted">You have not recorded an owned edition of this movie.</p>}
  <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10}}><Link className="button-secondary" href={manage}>{total>0?"Manage my copies / add edition":"Add or manage my copy"} →</Link></div>
  {(family.length>0||membershipError)&&<div style={{borderTop:"1px solid var(--border)",marginTop:14,paddingTop:10}}><h3 style={{fontSize:"1rem",margin:"0 0 6px"}}>Family ownership</h3>
   {membershipError&&<p role="alert">Family membership could not be checked.</p>}
   {family.map(g=><div key={g.id} style={{margin:"8px 0"}}><strong>{g.name}</strong>{g.failed?<p role="alert">Shared ownership unavailable.</p>:g.count>0?<><p style={{margin:"4px 0"}}>{copies(g.count)} shared by other members</p>{g.holdings.map((h,i)=><p key={i} className="detail-muted" style={{margin:"3px 0",overflowWrap:"anywhere"}}>{h.owner_name} — {h.format}{editionLabel(h.format,h.edition)?" · "+editionLabel(h.format,h.edition):""} · {copies(Number(h.quantity))}</p>)}</>:<p className="detail-muted" style={{margin:"4px 0"}}>No shared copies recorded.</p>}</div>)}
   <p className="detail-muted" style={{marginBottom:0}}>Only copies shared with each group are shown. Your own copies are listed above.</p></div>}
 </section>;
}
