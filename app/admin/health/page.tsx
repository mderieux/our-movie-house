import Link from "next/link";
import {requireCatalogAdmin} from "../access";
import {monthlyEmailConfigured} from "../../lib/monthly-email";
export const dynamic="force-dynamic";

type CountResult={count:number|null;error:unknown};
function readable(r:CountResult){return !r.error&&r.count!==null;}
function count(r:CountResult){return readable(r)?String(r.count):"Unavailable";}
function difference(a:CountResult,b:CountResult){return readable(a)&&readable(b)?String(Math.max(0,(a.count??0)-(b.count??0))):"Unavailable";}

export default async function SystemHealth(){
 const {supabase:s}=await requireCatalogAdmin();
 const started=Date.now();
 const results=await Promise.all([
  s.from("movies").select("id",{count:"exact",head:true}),
  s.from("people").select("id",{count:"exact",head:true}),
  s.from("movie_awards").select("id",{count:"exact",head:true}),
  s.from("movies").select("id",{count:"exact",head:true}).not("commons_image_credit","is",null),
  s.from("people").select("id",{count:"exact",head:true}).not("commons_image_credit","is",null),
  s.from("movies").select("id",{count:"exact",head:true}).or("poster_url.is.null,poster_url.eq."),
  s.from("people").select("id",{count:"exact",head:true}).or("photo_url.is.null,photo_url.eq."),
  s.from("omh_latest_history_reviews").select("id",{count:"exact",head:true}).eq("current_status","verified"),
  s.from("omh_latest_history_reviews").select("id",{count:"exact",head:true}).eq("current_status","disputed"),
  s.from("omh_latest_history_reviews").select("id",{count:"exact",head:true}).eq("current_status","pending"),
  s.from("omh_latest_history_reviews").select("id",{count:"exact",head:true}).eq("current_status","stale"),
  s.from("movie_awards").select("id",{count:"exact",head:true}).eq("verification_status","pending"),
  s.from("movie_awards").select("id",{count:"exact",head:true}).eq("verification_status","disputed"),
  s.from("omh_monthly_ballots").select("id",{count:"exact",head:true}).eq("phase","nominations"),
  s.from("omh_monthly_ballots").select("id",{count:"exact",head:true}).eq("phase","voting")
 ].map(async q=>{try{return await q;}catch{return {count:null,error:true};}}));
 const [movies,people,awards,movieDoc,personDoc,movieMissing,personMissing,verified,disputed,pending,stale,awardPending,awardDisputed,nominations,voting]=results;
 const passed=results.filter(readable).length;
 const elapsed=Date.now()-started;
 const mail=monthlyEmailConfigured(),retry=Boolean(process.env.CRON_SECRET);
 const configuredSite=Boolean(process.env.SITE_URL);
 const checks=[
  {name:"Supabase catalog queries",value:passed===results.length?"All checks responded":"Some queries unavailable",detail:passed+"/"+results.length+" count queries completed in "+elapsed+" ms",href:"/admin/quality"},
  {name:"Movie of the Month email",value:mail?"Configuration present":"Configuration missing",detail:"Server-side mail credentials only; delivery not tested.",href:"/admin/monthly"},
  {name:"Email retry authorization",value:retry?"Secret present":"Secret missing",detail:"Presence check only; scheduled execution not verified.",href:"/admin/monthly"},
  {name:"Canonical site configuration",value:configuredSite?"SITE_URL present":"Using default site origin",detail:"Presence check only; custom domain and DNS not tested.",href:"/admin/settings"}
 ];
 const maintenance=[
  {label:"Posters without licensing records",value:difference(movies,movieDoc),href:"/admin/wikidata/images?kind=movie&filter=unresolved"},
  {label:"Portraits without licensing records",value:difference(people,personDoc),href:"/admin/wikidata/images?kind=person&filter=unresolved"},
  {label:"Movies without poster URLs",value:count(movieMissing),href:"/admin/wikidata/images?kind=movie&filter=all"},
  {label:"People without portrait URLs",value:count(personMissing),href:"/admin/wikidata/images?kind=person&filter=all"},
  {label:"Disputed historical review entries",value:count(disputed),href:"/admin/history?status=disputed"},
  {label:"Pending historical review entries",value:count(pending),href:"/admin/history?status=pending"},
  {label:"Historical reviews changed since verification",value:count(stale),href:"/admin/history?status=stale"},
  {label:"Awards awaiting verification",value:count(awardPending),href:"/admin/awards"},
  {label:"Disputed award records",value:count(awardDisputed),href:"/admin/awards"}
 ];
 return <main className="section"><div className="container">
 <Link href="/admin" className="back-link">← Catalog Management</Link>
 <div className="eyebrow">Restricted administration</div><h1 className="omh-page-title">System Health &amp; Maintenance</h1>
 <p className="account-intro">Read-only snapshot of application database access, configuration and catalog maintenance. Checked <time dateTime={new Date().toISOString()}>{new Date().toISOString().replace("T"," ").slice(0,19)} UTC</time>.</p>
 <p><Link className="button-secondary" href="/admin/health" prefetch={false}>Refresh snapshot</Link></p>
 <section className="omh-dashboard-section"><h2>Service readiness</h2>
 {checks.map(c=><div className="omh-list-row" key={c.name}><div><strong>{c.name}</strong><p>{c.value}</p><p className="detail-muted">{c.detail}</p></div><Link href={c.href}>Details →</Link></div>)}
 </section>
 <section className="omh-dashboard-section"><h2>Catalog overview</h2><div className="omh-stat-grid">{[["Movies",movies],["People",people],["Award records",awards],["Verified historical entries",verified],["Nomination ballots",nominations],["Voting ballots",voting]].map(([label,r])=><div key={String(label)} className="omh-stat"><span className="detail-label">{String(label)}</span><strong>{count(r as CountResult)}</strong></div>)}</div></section>
 <section className="omh-dashboard-section"><h2>Maintenance queue</h2><p className="detail-muted">Stored review statuses indicate recorded evidence, not independent legal or historical verification.</p>
 {maintenance.map(m=><div className="omh-list-row" key={m.label}><div><strong>{m.label}</strong><p>{m.value}</p></div><Link href={m.href}>Review →</Link></div>)}</section>
 <section className="account-card"><h2>Checks outside this dashboard</h2><p>Browser behavior, image retrieval, authenticated workflows, database backups, row-level security, uptime and actual email delivery require separate tests. This page does not perform those checks or claim that a passing query establishes overall system health.</p><Link href="/admin/wikidata/images">Image accessibility and licensing review →</Link></section>
 </div></main>;
}
