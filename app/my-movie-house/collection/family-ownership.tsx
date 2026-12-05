import Link from "next/link";
import {createClient} from "../../lib/supabase/server";
import {uuidPattern,type OwnedTitle} from "../../lib/ownership";

type Holding={owner_id:string;owner_name:string;format:string;quantity:number};
type Match={kind:"catalog"|"personal";film_id:string;title:string;release_year:number|null;copy_count:number;formats:string[];holdings:Holding[]};
type Props={s:Awaited<ReturnType<typeof createClient>>;uid:string;q:string;format:string;film:string;personalRows:OwnedTitle[];family?:string;familyPage?:string;personalPage:number;personalFailed:boolean};
const path="/my-movie-house/collection";

export default async function FamilyOwnership({s,uid,q,format,film,personalRows,family,familyPage,personalPage,personalFailed}:Props){
 const membership=await s.from("family_group_members").select("group_id,family_group:family_groups!family_group_members_group_id_fkey(id,name)").eq("user_id",uid).order("group_id");
 if(membership.error)return <section id="family-ownership" className="account-card"><h2>Family ownership</h2><p role="alert">Family groups could not be checked.</p></section>;
 const groups=(membership.data??[]).flatMap(m=>{const group=Array.isArray(m.family_group)?m.family_group[0]:m.family_group;return group&&typeof group.id==="string"?[{id:group.id,name:String(group.name)}]:[];}).sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
 if(!groups.length)return <section id="family-ownership" className="account-card"><h2>Family ownership</h2><p>Join a family group to check shared libraries.</p><Link href="/families">My family groups →</Link></section>;
 const selected=typeof family==="string"&&uuidPattern.test(family)?groups.find(g=>g.id===family):groups[0];
 const raw=Number(familyPage),page=Number.isSafeInteger(raw)&&raw>0?Math.min(raw,100000):1,size=15;
 const exact=film?personalRows.find(r=>r.film_id===film&&r.kind==="catalog"):undefined;
 const privateFilm=film?personalRows.find(r=>r.film_id===film&&r.kind==="personal"):undefined;
 const search=exact?"":privateFilm?[privateFilm.title,privateFilm.release_year].filter(v=>v!=null).join(" "):q;
 const shouldSearch=Boolean(selected&&(q||film||format))&&(!film||!!exact||!!privateFilm);
 const result=shouldSearch?await s.rpc("omh_family_library_titles",{p_group:selected!.id,p_query:search,p_format:film?"":format,p_owner:null,p_offset:(page-1)*size,p_limit:size+1,p_exclude_self:true,p_catalog_film:exact?.film_id??null}):null;
 const rows=(result&&!result.error?(result.data??[]):[]) as Match[];
 const href=(n:number)=>path+"?"+new URLSearchParams({mode:"check",q,format,film,family:selected?.id??"",page:String(personalPage),familyPage:String(n)})+"#family-ownership";
 return <section id="family-ownership" className="account-card">
 <h2>Family ownership — other members</h2>
 <p>See copies shared by other members of one family at a time. Your personal copies are listed separately above.</p>
 <form method="get" action={path+"#family-ownership"} className="account-form"><input type="hidden" name="mode" value="check"/><input type="hidden" name="q" value={q}/><input type="hidden" name="format" value={format}/><input type="hidden" name="film" value={film}/><input type="hidden" name="page" value={personalPage}/><label>Family group<select name="family" defaultValue={selected?.id??""} required>{!selected&&<option value="" disabled>Choose a current group</option>}{groups.map(g=><option value={g.id} key={g.id}>{g.name}</option>)}</select></label><button className="button-secondary" type="submit">Check this family</button></form>
 {!selected?<p role="alert">The selected group is not available. Choose one of your current groups.</p>:!shouldSearch?<p>{film?"The selected movie could not be verified.":"Search a title or choose a format above to check shared ownership."}</p>:result?.error?<p role="alert">Family ownership is unavailable. Shared copies cannot be confirmed.</p>:<>
 <p><strong>{selected.name}</strong> · shared copies only</p>
 {privateFilm&&<p className="detail-muted">Private titles are matched by search text; confirm the release before buying.</p>}
 {!rows.length&&<p>No matching shared copies found{page>1?" on this page":""}. Members may have unshared movies.</p>}
 {rows.slice(0,size).map(r=>{const own=r.kind==="catalog"?personalRows.find(t=>t.kind==="catalog"&&t.film_id===r.film_id):undefined;return <article className="omh-list-row" key={r.kind+":"+r.film_id}><div><h3>{r.kind==="catalog"?<Link href={"/movies/"+r.film_id}>{r.title}</Link>:r.title} {r.release_year??""}</h3><p><strong>Family shared · {r.copy_count} {Number(r.copy_count)===1?"copy":"copies"}</strong></p><p>{r.formats.join(" · ")}</p><p>{[...new Set(r.holdings.map(h=>h.owner_name+" — "+h.format))].join("; ")}</p>{r.kind==="personal"?<small>Private title — confirm identity; not added to public catalog.</small>:!personalFailed&&own?<small>{Number(own.copy_count)>0?"You also own this movie":"No personal ownership recorded for this movie"}</small>:null}</div></article>})}
 <nav aria-label="Family ownership pages" className="omh-admin-actions">{page>1&&<Link href={href(page-1)}>Previous family results</Link>}{rows.length>size&&page<100000&&<Link href={href(page+1)}>Next family results</Link>}</nav>
 </>}
 {selected&&<p><Link href={"/families/"+selected.id+"/library?"+new URLSearchParams({q:search,format:film?"":format})}>Open full family library →</Link></p>}
 </section>;
}
