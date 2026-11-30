import {publicMetadata} from "../../lib/seo";
export const metadata=publicMetadata("Actor & Director Rankings","Explore performers and directors ranked by community reception of their catalog films.","/rankings/people");
import Link from "next/link";
import {loadLibrary} from "../../lib/library";
import {loadCinemaCredits,cinemaRole} from "../../lib/person-credits";
import {createClient} from "../../lib/supabase/server";
export default async function PeopleRankings({searchParams}:{searchParams:Promise<{role?:string}>}){
 const p=await searchParams;const role=p.role==="director"?"director":"performer";
 const s=await createClient();
 let rows:{id:string;name:string;photo_url:string|null;score:number;count:number}[]=[];let failed=false;
 try{
 const [library,{people,credits}]=await Promise.all([loadLibrary(),loadCinemaCredits()]);
 const legacy=new Map<string,string>();for(let offset=0;;offset+=500){const {data,error}=await s.from("movies").select("id,movie_id").order("id").range(offset,offset+499);if(error)throw error;for(const m of data??[])legacy.set(m.movie_id,m.id);if((data??[]).length<500)break;}
 const scores=new Map(library.filter(m=>m.communityScore!==null&&m.communityCount>=3&&Number.isFinite(m.communityScore)).map(m=>[m.id,m.communityScore!]));
 const eligible=new Map<string,Set<string>>();
 for(const c of credits){if(cinemaRole(c.credit_type)!==role)continue;const id=legacy.get(c.movie_id);if(!id||!scores.has(id))continue;const set=eligible.get(c.person_id)??new Set<string>();set.add(id);eligible.set(c.person_id,set);}
 rows=people.flatMap(person=>{const ids=eligible.get(person.person_id);if(!ids||ids.size<3)return [];const mean=[...ids].reduce((sum,id)=>sum+scores.get(id)!,0)/ids.size;return [{id:person.id,name:person.name,photo_url:person.photo_url,score:Math.round(mean*1000)/1000,count:ids.size}];}).sort((a,b)=>b.score-a.score||b.count-a.count||a.name.localeCompare(b.name)||a.id.localeCompare(b.id)).slice(0,100);
 }catch{failed=true;}
 return <main className="section omh-secondary-page"><div className="container"><Link href="/rankings" className="back-link">← Movie rankings</Link><div className="eyebrow">People of cinema</div><h1 className="omh-page-title">Actor &amp; Director Rankings</h1><p className="account-intro">Ranked by the equally weighted mean of eligible films' community scores, not by direct ratings of people. Each film needs three eligible member ratings, and each person needs three distinct qualifying films in the selected role. These rankings reflect only the current catalog.</p><div className="omh-link-grid"><Link aria-current={role==="performer"?"page":undefined} href="/rankings/people?role=performer">Actors &amp; actresses →</Link><Link aria-current={role==="director"?"page":undefined} href="/rankings/people?role=director">Directors →</Link></div>
 {failed?<p role="alert">Rankings unavailable.</p>:!rows.length?<p>Not enough qualifying films yet. Rankings will appear as community participation grows.</p>:<ol className="omh-people-ranking">{rows.map((r,i)=><li key={r.id}><span className="omh-person-rank">{i+1}</span><Link href={"/people/"+r.id} className="omh-ranking-person">{r.photo_url?<img className="omh-person-photo" data-person-id={r.id} src={r.photo_url} alt="" loading="lazy"/>:<span className="omh-person-initial">{r.name.slice(0,1)}</span>}<span><strong>{r.name}</strong><small>{r.count} qualifying films</small></span></Link><strong className="omh-score">{r.score.toFixed(3)}</strong></li>)}</ol>}
 <p className="omh-section-note">Ties are broken by qualifying film count, then name. Multiple credits on one film are counted once.</p></div></main>;
}
