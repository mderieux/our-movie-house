import {publicMetadata} from "../lib/seo";
export const metadata=publicMetadata("Awards & Recognition","Explore recorded cinema awards and film preservation recognition.","/awards");
import Link from "next/link";
import {loadAwards,awardOrganization} from "../lib/awards";
import {createClient} from "../lib/supabase/server";
export default async function AwardsPage(){
 const {awards,failed}=await loadAwards();const s=await createClient();
 const titles=new Map<string,string>();let movieError=false;
 for(let offset=0;;offset+=500){const {data,error}=await s.from("movies").select("id,title").order("id").range(offset,offset+499);if(error){movieError=true;break;}for(const m of data??[])titles.set(m.id,m.title);if(!data||data.length<500)break;}
 const best=awards.filter(a=>a.organization==="AMPAS"&&a.result==="Won"&&/^(best (motion )?picture|outstanding (production|motion picture))$/i.test(a.category));
 const groups=[...new Set(awards.map(a=>a.organization+"|"+a.event_year))];
 return <main className="account-page"><div className="account-shell"><Link href="/#movies" className="back-link">← Movie collection</Link><div className="eyebrow">Film History</div><h1>Awards &amp; Recognition</h1><p>Explore recorded awards by ceremony. This is a growing catalog, not a complete historical archive.</p>{failed||movieError?<p role="alert">Award collection temporarily unavailable.</p>:<><section className="account-card"><h2>Best Picture viewing challenge</h2><p>Explore the Academy Best Picture winners currently recorded in our collection. Add them to your watchlist from each film page.</p>{best.map(a=><p key={a.id}>{a.event_year} — <Link href={"/movies/"+a.movie_id}>{titles.get(a.movie_id)??"Film"}</Link></p>)}</section><section className="account-card"><h2>Study the awards</h2><p>Compare award recognition with your own six-lens rating. Which filmmaking choices might explain the result? How do the awards reflect their era?</p><Link href="/education">Film education guide</Link> · <Link href="/trivia/awards">Awards trivia</Link></section><section className="account-card"><h2>Ceremony timeline</h2>{groups.map(k=>{const rows=awards.filter(a=>a.organization+"|"+a.event_year===k);return <details key={k} style={{padding:12,borderBottom:"1px solid var(--border)"}}><summary>{rows[0].event_year} · {awardOrganization(rows[0].organization)} ({rows.length} records)</summary>{rows.map(a=><p key={a.id}><Link href={"/movies/"+a.movie_id}>{titles.get(a.movie_id)??"Film"}</Link> — {a.category}: {a.result}{a.recipient?" · "+a.recipient:""}</p>)}</details>})}</section></>}</div></main>;
}
