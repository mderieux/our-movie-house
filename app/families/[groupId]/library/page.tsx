import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {createClient} from "../../../lib/supabase/server";
import {featureVisible} from "../../../lib/feature-preferences";
import {getHiddenFeatures} from "../../../lib/feature-preferences-server";
import {ownershipFormats,uuidPattern} from "../../../lib/ownership";
import {changeFamilyLibrarySharing} from "./actions";
import LibraryNavigation from "../../../components/library-navigation";

export const dynamic="force-dynamic";
export const metadata={title:"Family Movie Library",robots:{index:false,follow:false}};
type Holding={owner_id:string;owner_name:string;format:string;edition:string|null;quantity:number};
type Row={kind:"catalog"|"personal";film_id:string;title:string;release_year:number|null;owner_count:number;copy_count:number;edition_count:number;formats:string[];holdings:Holding[];total_titles:number};
type Props={params:Promise<{groupId:string}>;searchParams:Promise<{q?:string;format?:string;owner?:string;genre?:string;decade?:string;page?:string;result?:string}>};
export default async function FamilyLibrary({params,searchParams}:Props){
 const {groupId}=await params;if(!uuidPattern.test(groupId))notFound();
 const path="/families/"+groupId+"/library",p=await searchParams,s=await createClient();
 const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next="+encodeURIComponent(path));
 const membership=await s.from("family_group_members").select("id").eq("group_id",groupId).eq("user_id",user.id).maybeSingle();
 if(membership.error||!membership.data)notFound();
 const hidden=await getHiddenFeatures(user);
 const group=await s.from("family_groups").select("name,visibility").eq("id",groupId).maybeSingle();
 if(group.error||!group.data)notFound();
 const q=typeof p.q==="string"?p.q.trim().slice(0,200):"",format=ownershipFormats.some(f=>f===p.format)?p.format!:"",owner=typeof p.owner==="string"&&uuidPattern.test(p.owner)?p.owner:"";
 const genre=typeof p.genre==="string"?p.genre.trim().slice(0,100):"",decade=typeof p.decade==="string"&&/^(18[89]0|19[0-9]0|20[0-9]0|2100)$/.test(p.decade)?p.decade:"";
 const raw=Number(p.page),page=Number.isSafeInteger(raw)&&raw>0?Math.min(raw,100000):1,size=30;
 const [sharing,inventory,memberRows]=await Promise.all([
   s.rpc("omh_family_library_sharing",{p_group:groupId,p_enabled:null}),
   s.rpc("omh_family_library_titles",{p_group:groupId,p_query:q,p_format:format,p_owner:owner||null,p_offset:(page-1)*size,p_limit:size+1,p_genre:genre,p_decade:decade?Number(decade):null}),
   s.from("family_group_members").select("user_id").eq("group_id",groupId).order("user_id").limit(1000)
 ]);
 const members:{id:string;name:string}[]=[];
 if(!memberRows.error){const ids=(memberRows.data??[]).map(m=>m.user_id);for(let i=0;i<ids.length;i+=100){
   const names=await s.from("profiles").select("id,display_name").in("id",ids.slice(i,i+100));
   if(!names.error)for(const n of names.data??[])members.push({id:n.id,name:n.display_name});
 }}
 members.sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
 const available=!sharing.error&&typeof sharing.data==="boolean";
 const rows=available&&!inventory.error?((inventory.data??[]) as Row[]):[],more=rows.length>size;
 const href=(n:number)=>path+"?"+new URLSearchParams({q,format,owner,genre,decade,page:String(n)})+"#family-library-results";
 return <main className="account-page omh-community-page omh-family-library"><div className="account-shell">
  <Link href={"/families/"+groupId} className="back-link">← Back to family group</Link>
  <div className="eyebrow">{group.data.name}</div><h1 className="omh-page-title">Family Movie Library</h1>
  <p className="account-intro">Find movies your family members have chosen to share, including their formats, editions and quantities. This is separate from your shared watchlist and ratings.</p>
  <LibraryNavigation current="family"/>
  <p><Link href="/my-movie-house/collection/family">← Choose another family library</Link></p>
  <nav className="omh-link-grid" aria-label="Related family tools"><Link href={"/families/"+groupId+"#family-watchlist"}>Shared watchlist →</Link><Link href={"/families/"+groupId+"#family-ratings"}>Family ratings →</Link><Link href="/my-movie-house/collection">My movie library →</Link></nav><section className="account-card"><h2>My library sharing</h2>
   {!available?<p role="alert">Sharing settings are unavailable. Your library sharing status could not be verified.</p>:<>
    <p><strong>{sharing.data?"Sharing with this group":"Not sharing with this group"}</strong></p>
    <p>Sharing includes your titles, including private titles, formats, edition descriptions, quantities and display name. Notes, barcodes, acquisition dates and storage locations are not included.</p>
    {group.data.visibility==="public"&&<p role="note"><strong>Public group:</strong> anyone who joins this group can see the library you share here. Only share if you are comfortable with future members seeing it.</p>}
    <form action={changeFamilyLibrarySharing} className="account-form"><input type="hidden" name="group" value={groupId}/><input type="hidden" name="enabled" value={sharing.data?"no":"yes"}/>
      {!sharing.data&&<label><input type="checkbox" name="confirm" value="yes" required/> I agree to share my entire movie inventory with this group.</label>}
      <button type="submit" className={sharing.data?"button-secondary":"button-primary"}>{sharing.data?"Stop sharing":"Share my library"}</button>
    </form><p className="detail-muted">You may stop sharing at any time. This removes future access but cannot recall information someone already saved.</p>
   </>}
   {(p.result==="error"||p.result==="invalid")&&<p role="alert">The sharing change could not be saved. Check your selection and try again.</p>}
   <Link href="/my-movie-house/collection">Manage my personal movie library →</Link>
  </section>
  <form method="get" action={path} className="account-form account-card"><h2>Check family ownership</h2>
   <label htmlFor="family-library-q">Title, title and year, or member name</label><input id="family-library-q" name="q" type="search" enterKeyHint="search" maxLength={200} defaultValue={q} placeholder="Casablanca 1942"/>
   <label>Format<select name="format" defaultValue={format}><option value="">All formats</option>{ownershipFormats.map(f=><option key={f}>{f}</option>)}</select></label>
   <label>Owner<select name="owner" defaultValue={owner}><option value="">All sharing members</option>{members.map(m=><option key={m.id} value={m.id}>{m.name}{m.id===user.id?" (you)":""}</option>)}{owner&&!members.some(m=>m.id===owner)&&<option value={owner}>Selected member</option>}</select></label>
   <label>Genre (catalog titles only)<input name="genre" type="text" maxLength={100} defaultValue={genre} placeholder="e.g. Western, Drama"/></label>
   <label>Release decade<select name="decade" defaultValue={decade}><option value="">All decades</option>{Array.from({length:23},(_,i)=>1880+i*10).map(d=><option key={d} value={d}>{d}s</option>)}</select></label>
   <p className="detail-muted">Genre uses the catalog's recorded primary or secondary genre. Private titles have no catalog genre and are excluded when this filter is set. Decades include private titles with a matching release year.</p>
   <button className="button-primary" type="submit">Search family library</button><Link href={path}>Clear filters</Link>
  </form>
  <section id="family-library-results" aria-label="Shared ownership results">
   {!available||inventory.error?<p role="alert">Shared inventory is unavailable. Ownership cannot be confirmed.</p>:<>
    <p className="collection-count">Page {page}{rows.length?` · ${rows[0].total_titles} matching title records`:""}</p>
    {!rows.length&&<p className="omh-social-empty">No matching shared copies found on this page. Unshared libraries are not included.</p>}
    <div className="account-card"><h2>Download family inventory</h2><a className="button-secondary" href={path+"/download?"+new URLSearchParams({q,format,owner,genre,decade})}>Download matching CSV</a> <a href={path+"/download"}>Download all shared editions</a><p className="detail-muted">Open the CSV in Excel or Google Sheets. Each row represents an edition record, including its owner and quantity. Downloads include all matching pages, up to 5,000 records; narrow the filters for larger inventories. Keep shared files private and download a fresh copy before shopping. Revoking sharing cannot recall a file already downloaded.</p></div>
    <p className="detail-muted">Counts and editions reflect your current filters and only libraries shared with this group. Private title records are kept separate rather than merged by name.</p>
    {rows.slice(0,size).map(r=><article className="account-card omh-library-record" key={r.kind+":"+r.film_id}>
      <h2>{r.kind==="catalog"?<Link href={"/movies/"+r.film_id}>{r.title}</Link>:r.title} {r.release_year!=null&&<small>({r.release_year})</small>}</h2>
      <p><strong>{r.copy_count} {Number(r.copy_count)===1?"copy":"copies"}</strong> · {r.owner_count} {Number(r.owner_count)===1?"owner":"owners"} · {r.edition_count} edition records</p>
      <div className="omh-format-tags">{r.formats.map(format=><span key={format}>{format}</span>)}</div>
      <p className="detail-muted">Owned by {[...new Map(r.holdings.map(h=>[h.owner_id,h.owner_name+(h.owner_id===user.id?" (you)":"")])).values()].join(", ")}</p>
      <details><summary style={{cursor:"pointer",minHeight:44,paddingBlock:10}}>View owners and editions</summary>
       {r.holdings.map((h,i)=><div key={h.owner_id+":"+i} style={{borderTop:"1px solid var(--border)",paddingBlock:10,overflowWrap:"anywhere"}}>
        <strong>{h.owner_name}{h.owner_id===user.id?" (you)":""}</strong><p>{h.format} · {h.quantity} {h.quantity===1?"copy":"copies"}</p>{h.edition&&<p>Edition: {h.edition}</p>}
       </div>)}
      </details>
      {r.kind==="catalog"?<div className="omh-link-grid"><Link href={"/movies/"+r.film_id+"#family-watchlists"}>Add to a family watchlist →</Link><Link href={"/movies/"+r.film_id+"#personal-rating"}>Rate this movie →</Link><Link href={"/my-movie-house/collection?mode=check&film="+r.film_id+"#ownership-results"}>Check my ownership →</Link>{featureVisible("/events",hidden)&&<Link href={"/events?movie="+r.film_id+"#event-plan"}>Plan a movie night →</Link>}</div>:<small>Private library title — not a public catalog entry</small>}
    </article>)}
    <nav aria-label="Family inventory pages" className="omh-load-more" style={{display:"flex",justifyContent:"center",flexWrap:"wrap",gap:12}}>{page>1&&<Link className="button-secondary" href={href(page-1)}>← Previous</Link>}{more&&page<100000&&<Link className="button-secondary" href={href(page+1)}>Next →</Link>}</nav>
   </>}
  </section>
 </div></main>;
}
