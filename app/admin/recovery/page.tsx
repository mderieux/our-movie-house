import Link from "next/link";
import {requireCatalogAdmin} from "../access";
export const dynamic="force-dynamic";

export default async function BackupRecovery(){
 const {supabase:s}=await requireCatalogAdmin();
 const results=await Promise.all([
  s.from("movies").select("id",{count:"exact",head:true}),
  s.from("people").select("id",{count:"exact",head:true}),
  s.from("movie_awards").select("id",{count:"exact",head:true}),
  s.from("omh_admin_activity").select("id",{count:"exact",head:true})
 ].map(async q=>{try{return await q;}catch{return {count:null,error:true};}}));
 const labels=["Catalog movies","People","Award records","Administrative activity records"];
 const checked=new Date().toISOString();
 const checks=[
  ["Managed backup availability","Not verified here. Confirm plan, most recent completed backup and retention in Supabase."],
  ["Independent encrypted export","Not verified here. Keep protected copies outside the production database and public repository."],
  ["Recovery rehearsal","Not verified here. Test a restore in an isolated, access-restricted environment with email disabled."],
  ["Application rollback","Identify a healthy Vercel deployment and confirm compatibility with the current database schema."],
  ["Storage and configuration","Preserve storage object contents separately, if used, and maintain secure configuration records."]
 ];
 return <main className="section"><div className="container">
 <Link className="back-link" href="/admin">← Administration Center</Link>
 <div className="eyebrow">Restricted administration</div><h1 className="omh-page-title">Backup &amp; Recovery</h1>
 <p className="account-intro">Review recovery readiness and find the owner controls for protecting website data. This read-only page cannot initiate backups, overwrite records or restore production.</p>
 <section className="omh-dashboard-section"><h2>Current catalog baseline</h2><p>Checked <time dateTime={checked}>{checked.replace("T"," ").slice(0,19)} UTC</time>. Counts reflect records visible to the signed-in administrator, not a backup or a complete database inventory.</p>
 <div className="omh-stat-grid">{results.map((r,i)=><div className="omh-stat" key={labels[i]}><span className="detail-label">{labels[i]}</span><strong>{r.error||r.count===null?"Unavailable":r.count}</strong></div>)}</div>
 <Link className="button-secondary" href="/admin/recovery" prefetch={false}>Refresh baseline</Link></section>
 <section className="omh-dashboard-section"><h2>Recovery readiness</h2>{checks.map(([name,detail])=><div className="omh-list-row" key={name}><div><strong>{name}</strong><p className="detail-muted">{detail}</p></div></div>)}
 <div className="omh-link-grid"><a href="https://supabase.com/dashboard" target="_blank" rel="noopener noreferrer">Open Supabase dashboard →</a><a href="https://supabase.com/docs/guides/platform/backups" target="_blank" rel="noopener noreferrer">Database backup instructions →</a><a href="https://vercel.com/dashboard" target="_blank" rel="noopener noreferrer">Open Vercel dashboard →</a><a href="https://github.com/mderieux/our-movie-house/blob/main/docs/backup-recovery.md" target="_blank" rel="noopener noreferrer">Recovery runbook →</a></div>
 <p className="detail-muted">Provider dashboards require their own authorized owner login. On Supabase, choose Our Movie House, then Database &gt; Backups.</p></section>
 <section className="omh-dashboard-section"><h2>Before a production release</h2><ol><li>Confirm a fresh recoverable database backup and note its timestamp.</li><li>Record the stable Git commit and Vercel deployment.</li><li>Review migration compatibility and recovery steps.</li><li>Verify access controls, public pages and critical member workflows.</li></ol></section>
 <section className="account-card"><h2>If something goes wrong</h2><p>Identify the affected component, preserve current data and inspect the activity log. A Vercel rollback does not restore database records. A database restore can replace newer changes and requires explicit owner approval and a downtime plan.</p><div className="omh-link-grid"><Link href="/admin/activity">Administration activity →</Link><Link href="/admin/health">System health →</Link></div></section>
 </div></main>;
}
