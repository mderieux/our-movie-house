import Link from "next/link";
import {requireCatalogAdmin} from "../access";
import snapshot from "./snapshot.json";
export const dynamic="force-dynamic";

export default async function Handbook({searchParams}:{searchParams:Promise<{q?:string;area?:string}>}){
 const {supabase}=await requireCatalogAdmin();
 const p=await searchParams;
 const q=typeof p.q==="string"?p.q.trim().slice(0,100):"";
 const needle=q.toLowerCase();
 const selectedArea=typeof p.area==="string"?p.area:"";
 const areaId=(area:string)=>area.toLowerCase().replace(/[^a-z]+/g,"-");
 const canonical=(value:unknown):string=>Array.isArray(value)?"["+value.map(canonical).join(",")+"]":value!==null&&typeof value==="object"?"{"+Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,val])=>JSON.stringify(key)+":"+canonical(val)).join(",")+"}":JSON.stringify(value)??"null";
 const result=await supabase.from("omh_handbook_snapshots").select("payload").eq("snapshot_id",snapshot.version).maybeSingle();
 // The release-pinned source remains available when the database mirror has not been applied.
 const db=result.error?null:result.data?.payload;
 const mirrorReady=Boolean(db)&&canonical(db)===canonical(snapshot);
 const doc:typeof snapshot=mirrorReady?db:snapshot;
 const matches=(...values:string[])=>!needle||values.some(v=>v.toLowerCase().includes(needle));
 const pages=doc.pages.filter(x=>matches(x.title,x.route,x.group,x.status));
 const features=doc.memberGuide.map(s=>({...s,items:s.items.filter(i=>matches(s.title,...i))})).filter(s=>s.items.length);
 return <main className="section"><div className="container">
 <Link href="/admin" className="back-link">← Administration Center</Link>
 <div className="eyebrow">Restricted administration · Living documentation</div>
 <h1 className="omh-page-title">Website Management Center</h1>
 <p className="account-intro">The Our Movie House Master Handbook: discover what exists, where it lives, and what still needs verification.</p>
 <p className="detail-muted">Snapshot {doc.date} · Source {doc.sourceCommit.slice(0,7)} · {mirrorReady?"Database snapshot":"Source snapshot (database mirror unavailable)"}. {doc.coverage}</p>
 <nav className="omh-mobile-community-jumps" aria-label="Handbook sections"><a href="#map">Website map</a><a href="#atlas">Page atlas</a><a href="#features">Feature encyclopedia</a><a href="#roles">User journeys</a><a href="#technical">Technical reference</a><a href="#history">Development history</a><a href="#roadmap">Roadmap</a></nav>
 <div className="omh-stat-grid">{[["Page templates",doc.pages.length],["Member guide entries",doc.memberGuide.reduce((n,s)=>n+s.items.length,0)],["Route handlers",doc.handlers.length],["Database tables at audit",doc.databaseAudit.tables]].map(([label,n])=><div className="omh-stat" key={label}><small>{label}</small><strong>{n}</strong></div>)}</div>
 <section id="map" className="omh-dashboard-section"><h2>Website map</h2><p>Desktop: Home, My Movie House, Movies, Movie Ownership, Community, Explore. Learn &amp; Play is inside Explore; account and admin are available from the profile menu. Mobile: Home, My House, Catalog, Collection, More.</p><div className="omh-link-grid">{doc.areas.map(([area,description])=><a key={area} href={"/admin/handbook?"+new URLSearchParams({area:areaId(area),...(q?{q}:{})}).toString()+"#area-"+areaId(area)}><strong>{area}</strong> — {description}</a>)}</div><p>Map groups organize related pages; they do not imply every page is linked directly from the main menu.</p></section>
 <form method="get" className="account-form account-card"><label>Search pages and features<input name="q" type="search" defaultValue={q} maxLength={100} placeholder="Classrooms, ownership, photos…"/></label><button className="button-primary">Search handbook</button>{q&&<Link href="/admin/handbook">Clear search</Link>}</form>
 <section id="atlas" className="omh-dashboard-section"><h2>Page atlas ({pages.length} matching templates)</h2><p>Dynamic paths need a valid record. Presence means a source file was found, not that the live route or permissions were tested.</p>{doc.areas.map(([area])=>{const rows=pages.filter(x=>x.group===area);return <details key={area} id={"area-"+areaId(area)} className="account-card" open={Boolean(q)||selectedArea===areaId(area)||undefined}><summary>{area} ({rows.length})</summary>{rows.map(x=><div className="omh-list-row" key={x.route}><div><strong>{x.title}</strong><p><code>{x.route}</code></p><small className="detail-muted">{x.status}</small></div>{x.linkable?<Link href={x.route} prefetch={false}>Open →</Link>:<span className="detail-muted">Context required</span>}</div>)}</details>})}</section>
 <section id="features" className="omh-dashboard-section"><h2>Feature encyclopedia</h2><p>Existing member guide instructions are indexed here for reference. They may need re-verification following later releases.</p>{features.length?features.map(s=><details className="account-card" key={s.id} open={Boolean(q)||undefined}><summary>{s.title} ({s.items.length})</summary>{s.items.map(([title,href,purpose,steps])=><article key={title}><h3>{title}</h3><p>{purpose}</p><p>{steps}</p><Link href={href} prefetch={false}>Open feature →</Link></article>)}</details>):<p>No matching guide entries.</p>}<Link href="/guide">Open existing member guide →</Link></section>
 <section id="roles" className="omh-dashboard-section"><h2>User journeys</h2><div className="account-card"><h3>Visitor</h3><p>Home → Catalog → Movie detail → Learn &amp; Play → Join.</p><h3>Member</h3><p>My Movie House → Rate a movie → Watchlist or diary → Ownership → Customize privacy.</p><h3>Family organizer</h3><p>Community → Family Groups → Invite members → Family library → Movie Nights.</p><h3>Adult film educator</h3><p>Explore → Learn &amp; Play → Classrooms → Create class → Invite adult students → Assign films → Grade and export.</p><p>Schoolchildren are not supported until additional safeguards are reviewed.</p><h3>Administrator</h3><p>Account menu → Admin → Catalog, imports, licensing, reports, maintenance or handbook. Individual access controls still require workflow verification.</p></div></section>
 <section id="technical" className="omh-dashboard-section"><h2>Technical reference</h2><p>Next.js App Router, Supabase database and authentication, GitHub source, Vercel hosting. {doc.databaseAudit.tables} tables, {doc.databaseAudit.rlsEnabledTables} with RLS enabled, and {doc.databaseAudit.views} views at the initial audit. {doc.databaseAudit.qualification}</p><details className="account-card"><summary>Non-page route handlers ({doc.handlers.length})</summary>{doc.handlers.map(h=><p key={h.route}><code>{h.route}</code> — {h.source}</p>)}</details><p><Link href="/admin/health">System health</Link> · <Link href="/admin/recovery">Backup &amp; recovery</Link> · <Link href="/admin/settings">Website settings</Link></p></section>
 <section id="history" className="omh-dashboard-section"><h2>Development history</h2><p>The existing release history and activity log are the maintained records. A completed build is not proof of a fully working feature.</p><div className="omh-link-grid"><Link href="/admin/releases">Release History &amp; Development Log →</Link><Link href="/admin/activity">Activity Log →</Link></div></section>
 <section id="roadmap" className="omh-dashboard-section"><h2>Roadmap and verification queue</h2>{doc.roadmap.map(([title,description])=><div className="omh-list-row" key={title}><strong>{title}</strong><p>{description}</p></div>)}<p>This first snapshot is read-only. Future releases must update the source inventory and database mirror together.</p></section>
 </div></main>;
}
