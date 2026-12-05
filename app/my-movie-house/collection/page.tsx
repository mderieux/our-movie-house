import Link from "next/link";
import PendingSubmit from "../../components/pending-submit";
import CatalogImage from "../../components/catalog-image";
import CollectionViews,{OwnershipSearch} from "./collection-views";
import FamilyOwnership from "./family-ownership";
import LibraryNavigation from "../../components/library-navigation";
import {redirect} from "next/navigation";
import {createClient} from "../../lib/supabase/server";
import {ownershipFormats,uuidPattern,type OwnedTitle,type OwnedEdition,type OwnershipStats} from "../../lib/ownership";
import {saveEdition,updateLegacyEdition,removeEdition,addPrivateFilm} from "./actions";
export const dynamic="force-dynamic";
const path="/my-movie-house/collection";
function Context({film,mode,q,format}:{film:OwnedTitle;mode:string;q:string;format:string}){return <><input type="hidden" name="film" value={film.film_id}/><input type="hidden" name="kind" value={film.kind}/><input type="hidden" name="mode" value={mode}/><input type="hidden" name="q" value={q}/><input type="hidden" name="filter_format" value={format}/></>;}
function Fields({edition}:{edition?:OwnedEdition}){return <><div className="omh-copy-form-grid"><label>Format<select name="format" required defaultValue={edition?.format??"DVD"}>{ownershipFormats.map(f=><option key={f}>{f}</option>)}</select></label><label>Quantity<input name="quantity" inputMode="numeric" type="number" min={1} max={1000} required defaultValue={edition?.quantity??1}/></label><label>Edition (optional)<input name="edition" maxLength={200} defaultValue={edition?.edition??""}/></label><label>Acquired on (optional)<input name="date" type="date" defaultValue={edition?.acquired_on??""}/></label></div><details open={!!(edition?.distributor||edition?.barcode||edition?.location||edition?.notes)}><summary>More collector details</summary><div className="omh-copy-form-grid"><label>Distributor<input name="distributor" maxLength={120} defaultValue={edition?.distributor??""}/></label><label>Barcode<input name="barcode" inputMode="numeric" pattern="[0-9]{8,14}" maxLength={14} defaultValue={edition?.barcode??""}/></label><label>Storage location<input name="location" maxLength={120} defaultValue={edition?.location??""}/></label><label>Notes<textarea name="notes" rows={2} maxLength={2000} defaultValue={edition?.notes??""}/></label></div></details></>;}

// Shopping mode combines personal catalog records and opted-in family holdings by exact film ID.
// Private titles from different accounts are intentionally not merged by title text.
type SharedHolding={owner_name:string;format:string;edition?:string|null;quantity:number};
type SharedTitle={kind:"catalog"|"personal";film_id:string;title:string;release_year:number|null;copy_count:number;formats:string[];holdings:SharedHolding[];total_titles:number};
type ShoppingProps={s:Awaited<ReturnType<typeof createClient>>;uid:string;q:string;format:string;family?:string;page:number;personalRows:OwnedTitle[];personalTotal:number|null;personalFailed:boolean};
async function ShoppingResults({s,uid,q,format,family,page,personalRows,personalTotal,personalFailed}:ShoppingProps){
 const membership=await s.from("family_group_members").select("group_id,family_group:family_groups!family_group_members_group_id_fkey(id,name)").eq("user_id",uid).order("group_id");
 const groups=(membership.data??[]).flatMap(m=>{const g=Array.isArray(m.family_group)?m.family_group[0]:m.family_group;return g&&typeof g.id==="string"?[{id:g.id,name:String(g.name)}]:[];}).sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
 const selected=family?groups.find(g=>g.id===family):groups[0];
 const searching=true,limit=100,personalCap=500;
 const result=searching&&selected?await s.rpc("omh_family_library_titles",{p_group:selected.id,p_query:q,p_format:format,p_owner:null,p_offset:0,p_limit:limit+1,p_exclude_self:true}):null;
 const shared=(result&&!result.error?(result.data??[]):[]) as SharedTitle[];
 const familyTruncated=shared.length>limit||Number(shared[0]?.total_titles??0)>limit;
 const personalTruncated=Number(personalTotal??0)>personalCap;
 const familyFailed=Boolean(membership.error||result?.error||(family&&!selected));
 const completeFamily=Boolean(selected&&result&&!familyFailed&&!familyTruncated);
 const completePersonal=!personalFailed&&!personalTruncated;
 const entries=new Map<string,{title:string;year:number|null;kind:"catalog"|"personal";id:string;personal?:OwnedTitle;shared?:SharedTitle}>();
 const key=(kind:string,id:string,origin:string)=>kind==="catalog"?"catalog:"+id.toLowerCase():origin+":"+id;
 if(searching&&!personalFailed)for(const r of personalRows){entries.set(key(r.kind,r.film_id,"mine"),{title:r.title,year:r.release_year,kind:r.kind,id:r.film_id,personal:r});}
 for(const r of shared.slice(0,limit)){const k=key(r.kind,r.film_id,"family"),prior=entries.get(k);entries.set(k,{title:prior?.title??r.title,year:prior?.year??r.release_year,kind:r.kind,id:r.film_id,personal:prior?.personal,shared:r});}
 const sorted=Array.from(entries.values()).sort((a,b)=>a.title.localeCompare(b.title)||(a.year??0)-(b.year??0)||a.id.localeCompare(b.id));
 const size=30,currentPage=Math.min(page,Math.max(1,Math.ceil(sorted.length/size))),visible=sorted.slice((currentPage-1)*size,currentPage*size);
 const ids=visible.filter(r=>r.kind==="catalog").map(r=>r.id);
 const posterResult=ids.length?await s.from("movies").select("id,poster_url").in("id",ids):null;
 const posters=new Map<string,string|null>();for(const m of posterResult?.data??[])posters.set(String(m.id).toLowerCase(),m.poster_url);
 const url=(p:number)=>path+"?"+new URLSearchParams({mode:"check",q,format,...(selected?{family:selected.id}:{}),page:String(p)})+"#ownership-results";
 const manage=(id:string)=>path+"?"+new URLSearchParams({mode:"check",q,format,film:id,...(selected?{family:selected.id}:{})})+"#ownership-results";
 return <section id="family-ownership" className="omh-shopping-results">
  <details className="account-card omh-secondary-section" style={{padding:"10px 14px",marginBottom:12}}>
   <summary style={{cursor:"pointer",fontWeight:600}}>Check personal &amp; family ownership{selected&&!familyFailed&&<span className="detail-muted" style={{fontWeight:400,marginLeft:8}}>· {selected.name}</span>}</summary>
   <div style={{paddingTop:12}}>
   {groups.length>0&&<form method="get" action={path+"#ownership-results"} className="account-form"><input type="hidden" name="mode" value="check"/><input type="hidden" name="q" value={q}/><input type="hidden" name="format" value={format}/><label>Family library<select name="family" defaultValue={selected?.id??""} required>{!selected&&<option value="" disabled>Choose a family group</option>}{groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label><button className="button-secondary" type="submit">Check this family</button></form>}
   {familyFailed?<p role="alert">Family ownership could not be checked for this selection. Personal results are still shown where available.</p>:selected?<p className="detail-muted">Checking <strong>{selected.name}</strong> — only copies that other members choose to share. <Link href={"/families/"+selected.id+"/library"}>Open family library &amp; sharing settings →</Link></p>:<p>Personal search only. <Link href="/families">Join a family group</Link> to check shared copies.</p>}
   </div>
  </details>
  {familyFailed&&<p role="alert" className="detail-muted">Family ownership could not be confirmed. Expand the family settings above to check your selection.</p>}
  {searching&&<div id="ownership-results" className="omh-ownership-results">
   <h2>Ownership results</h2>
   {personalFailed&&<p role="alert">Personal ownership is unavailable. Personal copies cannot be confirmed.</p>}
   {(familyTruncated||personalTruncated)&&<p role="note">This broad search is limited to the first {personalCap} personal/catalog matches and {limit} family matches. Narrow the title or year for a complete check.</p>}
   <p className="collection-count">{sorted.length} {(familyTruncated||personalTruncated)?"shown ":"matching "}title {sorted.length===1?"record":"records"}</p>
   {visible.length===0&&<p className="omh-personal-empty">No matching records found in the available results. Unshared or unrecorded movies may still be owned.</p>}
   {visible.map(r=>{
    const mine=Number(r.personal?.copy_count??0),familyCopies=Number(r.shared?.copy_count??0);
    const distinctPrivate=r.kind==="personal"&&!!r.shared&&!r.personal;
    const personalKnown=!!r.personal||(!distinctPrivate&&completePersonal);
    const familyKnown=completeFamily&&r.kind==="catalog";
    const status=mine>0&&familyCopies>0?"You and your family own it":familyCopies>0?"Family owns it":mine>0?"You own it":personalKnown&&(familyKnown||(!selected&&!familyFailed))?"No matching ownership recorded":"Ownership not fully confirmed";
    return <article className="account-card omh-collection-row" key={key(r.kind,r.id,r.shared&&!r.personal?"family":"mine")}>
     <div className="omh-ownership-summary" style={{display:"grid",gridTemplateColumns:"64px minmax(0,1fr)",gap:12,alignItems:"start"}}>
      <div style={{width:64,height:96,overflow:"hidden",borderRadius:5,background:"#242321"}}><CatalogImage src={r.kind==="catalog"?posters.get(r.id.toLowerCase())??null:null} alt={r.title+" poster"} width={64} height={96} loading="lazy" style={{display:"block",width:"100%",height:"100%",objectFit:"contain"}}/></div>
      <div style={{minWidth:0}}><h3 style={{marginTop:0,overflowWrap:"anywhere"}}>{r.kind==="catalog"?<Link href={"/movies/"+r.id}>{r.title}</Link>:r.title}{r.year?" ("+r.year+")":""}</h3>
       <p className={"omh-owned-status "+(mine>0||familyCopies>0?"is-owned":"not-owned")}>{status}</p>
       <div style={{marginTop:10}}><strong>Family ownership</strong>{familyCopies>0?<><p style={{margin:"4px 0"}}>{familyCopies} {familyCopies===1?"shared copy":"shared copies"} · {r.shared?.formats.join(" · ")}</p>{r.shared?.holdings.map((h,i)=><p className="detail-muted" style={{margin:"3px 0",overflowWrap:"anywhere"}} key={i}>{h.owner_name} — {h.format} · {h.quantity} {Number(h.quantity)===1?"copy":"copies"}{h.edition?" · "+h.edition:""}</p>)}</>:<p className="detail-muted" style={{margin:"4px 0"}}>{familyKnown?"No shared matching copy recorded":selected?"Not confirmed in these shared results":"No family library selected"}</p>}</div>
       <div style={{marginTop:10}}><strong>My personal ownership</strong><p className="detail-muted" style={{margin:"4px 0"}}>{mine>0?mine+" "+(mine===1?"copy":"copies")+(format?" (all owned formats)":"")+" · "+(r.personal?.formats.join(" · ")??""):distinctPrivate?"Separate private title; confirm the release before purchasing.":personalKnown?"No matching personal copy recorded":"Personal ownership not confirmed"}</p></div>
       {(r.personal||r.kind==="catalog")&&<Link className="button-secondary" href={manage(r.id)}>{mine>0?"Manage my copies":"Add or manage my copy"}</Link>}
       {r.kind==="personal"&&<p className="detail-muted">Private title — check the year; similarly named private records are not automatically merged.</p>}
      </div>
     </div>
    </article>;
   })}
   <nav aria-label="Ownership results pages" className="omh-admin-actions">{currentPage>1&&<Link href={url(currentPage-1)}>Previous</Link>}{currentPage*size<sorted.length&&<Link href={url(currentPage+1)}>Next</Link>}</nav>
   <p className="detail-muted">Only recorded personal copies and opted-in shared copies are shown. A missing record is not proof that nobody owns the film.</p>
  </div>}
 </section>;
}

export default async function Collection({searchParams}:{searchParams:Promise<{q?:string;mode?:string;format?:string;page?:string;film?:string;result?:string;family?:string;familyPage?:string}>}){
 const p=await searchParams,s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next="+encodeURIComponent(path+(p.mode==="check"?"?mode=check":"")));
 const q=typeof p.q==="string"?p.q.trim().slice(0,200):"",mode=p.mode==="check"?"check":"owned",format=ownershipFormats.some(f=>f===p.format)?p.format!:"",page=Math.max(1,Math.min(100000,Math.floor(Number(p.page)||1))),size=30,film=typeof p.film==="string"&&uuidPattern.test(p.film)?p.film:"";
 const shopping=mode==="check"&&!film;
 let query=s.from("omh_collection_titles").select("kind,film_id,title,release_year,edition_count,copy_count,formats",{count:"exact"}).order("title").order("release_year").order("kind").order("film_id");
 if(film)query=query.eq("film_id",film);else{if(mode==="owned")query=query.gt("copy_count",0);if(q)query=query.ilike("search_text","%"+q.replace(/[\\%_]/g,c=>"\\"+c)+"%");if(format)query=query.contains("formats",[format]);}
 const [titles,stats]=await Promise.all([query.range(shopping?0:(page-1)*size,shopping?499:page*size-1),s.rpc("omh_collection_stats").maybeSingle()]);
 const rows=(titles.data??[]) as OwnedTitle[],totals=stats.data as OwnershipStats|null;
 const catalogIds=shopping?[]:rows.filter(t=>t.kind==="catalog").map(t=>t.film_id);
 const posters=new Map<string,string|null>();
 const ratings=new Map<string,number>();
 if(catalogIds.length){
   const [posterResult,ratingResult]=await Promise.all([
     s.from("movies").select("id,poster_url").in("id",catalogIds),
     !film?s.from("ratings").select("movie_id,score").eq("user_id",user.id).in("movie_id",catalogIds):Promise.resolve(null),
   ]);
   if(posterResult.error)console.error("Ownership poster lookup failed",posterResult.error.code);
   for(const m of posterResult.data??[])posters.set(String(m.id).toLowerCase(),m.poster_url);
   if(ratingResult&&!ratingResult.error)for(const row of ratingResult.data??[]){if(row.score!=null&&Number.isFinite(Number(row.score)))ratings.set(String(row.movie_id).toLowerCase(),Number(row.score));}
 }
 // Load individual editions only when a film is explicitly selected; paginate edition details without a fixed 1,000-row cutoff.
 let editions:OwnedEdition[]=[];let editionError=false;
 if(film&&rows.length){for(let offset=0;;offset+=250){const r=await s.from("omh_collection_editions").select("kind,film_id,record_key,edition_id,format,edition,quantity,acquired_on,distributor,barcode,location,notes").eq("user_id",user.id).eq("film_id",film).order("format").order("record_key").range(offset,offset+249);if(r.error){editionError=true;break;}editions.push(...((r.data??[]) as OwnedEdition[]));if((r.data??[]).length<250)break;}}
 const selectedFamily=mode==="check"&&typeof p.family==="string"&&uuidPattern.test(p.family)?p.family:"";
 const href=(v:Record<string,string>)=>path+"?"+new URLSearchParams({mode,q,format,...(selectedFamily?{family:selectedFamily}:{}),...v}).toString();
 const messages:Record<string,string>={saved:"Ownership saved.",removed:"Edition removed.",private:"Private movie saved. Add your owned format below.",matched:"Existing film found. Manage formats below.",ambiguous:"Multiple catalog matches. Search the title and choose the correct film.",invalid:"Check the fields and confirmation.",error:"Unable to save your change."};
 return <main className="section omh-ownership-page" data-ownership-mode={mode}><div className="container"><Link href="/my-movie-house" className="back-link">← My Movie House</Link><div className="eyebrow">Private collection</div><h1 className="omh-page-title">{mode==="check"?"Do I Own It?":"My Movie Library"}</h1><p className="account-intro">{mode==="check"?"Search your personal collection and shared family inventories before buying.":"All your films, formats and individual editions, in one place."} Ownership is private by default and independent of ratings and publication. You can choose to share it with individual family groups.</p>
 <LibraryNavigation current={mode==="check"?"check":"collection"}/>
 <nav className="omh-library-related" aria-label="Related personal tools"><Link href="/my-movie-house/library#diary">Viewing diary →</Link><Link href="/watchlist">Watchlist →</Link></nav>
 {p.result&&messages[p.result]&&<p id="ownership-status" role="status" className="account-alert">{messages[p.result]}</p>}

 <OwnershipSearch q={q} format={format} mode={mode} family={selectedFamily}/>
 
 {mode==="owned"&&<div className="omh-stat-grid omh-ownership-stats">{[["Unique film records",totals?.films],["Edition records",totals?.editions],["Total copies",totals?.copies],["Known physical copies",totals?.physical_copies]].map(([label,n])=><div className="omh-stat" key={String(label)}><span className="detail-label">{label}</span><strong>{stats.error||n===undefined?"—":n}</strong></div>)}</div>}
 {shopping&&<ShoppingResults s={s} uid={user.id} q={q} format={format} family={selectedFamily||undefined} page={page} personalRows={rows} personalTotal={titles.count} personalFailed={Boolean(titles.error)}/>}
 {!shopping&&<div id="ownership-results" className="omh-ownership-results">{mode==="check"&&<h2>My personal ownership</h2>}{film&&<p><Link className="button-secondary" href={href({film:"",page:"1"})+"#ownership-results"}>← Back to results</Link></p>}
 {titles.error?<p role="alert">Collection search is unavailable; ownership cannot be confirmed.</p>:<><p className="collection-count">{titles.count??0} {film?"matching film":"matching titles"}</p>{!rows.length&&<p className="omh-personal-empty">{mode==="check"?"No matching title in the catalog or your private list. This does not prove you do not own it.":"No owned films match this search."}</p>}
 <CollectionViews key={JSON.stringify([mode,q,format,page,film])} mode={mode} detail={Boolean(film)} items={rows.map(t=>({id:t.kind+":"+t.film_id,title:t.title,year:t.release_year,formats:t.formats,copies:t.copy_count,poster:t.kind==="catalog"?posters.get(String(t.film_id).toLowerCase())??null:null,rating:t.kind==="catalog"?ratings.get(String(t.film_id).toLowerCase())??null:null,detailHref:t.kind==="catalog"?"/movies/"+t.film_id:href({film:t.film_id,page:"1"})+"#ownership-results",manageHref:href({film:t.film_id,page:"1"})+"#ownership-results"}))}>
 {rows.map(t=><article className="account-card omh-collection-row" key={t.kind+":"+t.film_id}><div className="omh-ownership-summary" style={{display:"grid",gridTemplateColumns:"72px minmax(0,1fr)",gap:12,alignItems:"start"}}><div className="omh-ownership-art" style={{position:"relative",display:"block",width:72,height:108,flexShrink:0,overflow:"hidden",borderRadius:5,background:"#242321"}}><CatalogImage className="omh-ownership-poster" src={t.kind==="catalog"?posters.get(String(t.film_id).toLowerCase()):null} alt={t.title+" poster"} width={72} height={108} loading="eager" style={{display:"block",width:"100%",height:"100%",objectFit:"contain"}}/></div><div className="omh-ownership-summary-body"><div className="omh-collection-title"><div><h3>{t.kind==="catalog"?<Link href={"/movies/"+t.film_id}>{t.title}</Link>:t.title} {t.release_year?"("+t.release_year+")":""}</h3><p className="detail-muted">{t.kind==="personal"?"Private title":"Public catalog"}</p></div><span className={"omh-owned-status"+(t.copy_count>0?" is-owned":" not-owned")}>{t.copy_count>0?"Owned · "+t.copy_count+" "+(t.copy_count===1?"copy":"copies"):"No ownership recorded"}</span></div><div className="omh-format-tags">{t.formats.map(f=><span key={f}>{f}</span>)}</div></div></div>
 {film===t.film_id?<>{editionError?<p role="alert">Edition details could not be loaded.</p>:editions.filter(e=>e.kind===t.kind).map(e=><div className="omh-copy-card" key={e.record_key}><strong>{e.format} · {e.quantity} {e.quantity===1?"copy":"copies"}</strong><p>{[e.edition,e.distributor,e.acquired_on,e.location].filter(Boolean).join(" · ")}</p>{e.barcode&&<p>Barcode: {e.barcode}</p>}{e.notes&&<p>{e.notes}</p>}<details><summary>Edit edition</summary>{e.edition_id?<form className="account-form" action={saveEdition}><Context film={t} mode={mode} q={q} format={format}/><input type="hidden" name="edition_id" value={e.edition_id}/><Fields edition={e}/><PendingSubmit className="button-secondary" pendingLabel="Saving changes…">Save changes</PendingSubmit></form>:<form className="account-form" action={updateLegacyEdition}><Context film={t} mode={mode} q={q} format={format}/><input type="hidden" name="old_format" value={e.format}/><p>Original ownership record. Add another edition for additional copies.</p><label>Edition<input name="edition" defaultValue={e.edition??""} maxLength={200}/></label><label>Acquired on<input name="date" type="date" defaultValue={e.acquired_on??""}/></label><PendingSubmit className="button-secondary" pendingLabel="Saving changes…">Save changes</PendingSubmit></form>}</details><details><summary>Remove this edition</summary><form className="account-form" action={removeEdition}><Context film={t} mode={mode} q={q} format={format}/><input type="hidden" name="edition_id" value={e.edition_id??""}/><input type="hidden" name="old_format" value={e.format}/><label><input type="checkbox" name="confirm" value="yes" required/> Remove this ownership record ({e.quantity} {e.quantity===1?"copy":"copies"}).</label><PendingSubmit className="button-secondary" pendingLabel="Removing…">Remove</PendingSubmit></form></details></div>)}
 <details className="omh-ownership-add" open={t.copy_count===0}><summary>Add {t.copy_count?"another":"an owned"} edition</summary><form action={saveEdition} className="account-form"><Context film={t} mode={mode} q={q} format={format}/><Fields/><PendingSubmit pendingLabel="Adding copy…">Add owned copy</PendingSubmit></form></details></>:<Link className="button-secondary" href={href({film:t.film_id,page:"1"})+"#ownership-results"}>{t.copy_count?"Manage owned formats":"Add owned format"}</Link>}</article>)}
 </CollectionViews>
 <nav className="omh-admin-actions" aria-label="Collection pages">{page>1&&<Link href={href({page:String(page-1)})+"#ownership-results"}>Previous</Link>}{(titles.count??0)>page*size&&<Link href={href({page:String(page+1)})+"#ownership-results"}>Next</Link>}</nav></>}</div>}
 {mode==="check"&&!shopping&&<FamilyOwnership s={s} uid={user.id} q={q} format={format} film={film} personalRows={rows} family={p.family} familyPage={p.familyPage} personalPage={page} personalFailed={Boolean(titles.error)}/>}
 {mode==="check"&&<details className="omh-ownership-stats-details"><summary>Collection totals</summary><div className="omh-stat-grid omh-ownership-stats">{[["Unique film records",totals?.films],["Edition records",totals?.editions],["Total copies",totals?.copies],["Known physical copies",totals?.physical_copies]].map(([label,n])=><div className="omh-stat" key={String(label)}><span className="detail-label">{label}</span><strong>{stats.error||n===undefined?"—":n}</strong></div>)}</div></details>}
 {mode==="check"&&<details className="account-card omh-secondary-section"><summary>Download offline ownership checker</summary><div className="omh-link-grid" style={{marginTop:12}}><a href={path+"/offline"} download>Download spreadsheet (Google Sheets / Excel) →</a><Link href={path+"/print"}>Printable checklist / Save as PDF →</Link><Link href={path+"/family"}>Download a shared family inventory →</Link></div><p className="detail-muted">Save a fresh private snapshot before shopping. Open the spreadsheet in Google Sheets and make it available offline, or save the printable checklist as a PDF. The personal downloads exclude notes, barcodes and storage locations; shared family inventories are separate.</p></details>}
 <details className="account-card omh-secondary-section" open={Boolean(!shopping&&q&&!rows.length&&!titles.error)}><summary>Can't find the movie?</summary><p>Want a missing classic in the shared catalog instead? <Link href={"/movies/suggest"+(q?"?"+new URLSearchParams({q}):"")}>Suggest a Classic →</Link>. Suggestions are reviewed by an administrator and do not change your private collection.</p><p>Record a private title from any supported year. Exact catalog title/year matches will use the existing public entry. This never publishes a film.</p><form action={addPrivateFilm} className="account-form"><input type="hidden" name="mode" value="check"/><label>Movie title<input name="title" required maxLength={200}/></label><label>Original release year<input name="year" inputMode="numeric" type="number" min={1880} max={2100} required/></label><PendingSubmit pendingLabel="Finding or adding title…">Find or add private title</PendingSubmit></form></details><details className="account-card omh-secondary-section"><summary>Manage or export my collection</summary><div className="omh-link-grid"><Link href={path+"/portability"}>Download / Import collection →</Link><Link href="/my-movie-house/personal-titles">Private titles &amp; publication requests →</Link></div></details></div></main>;
}
