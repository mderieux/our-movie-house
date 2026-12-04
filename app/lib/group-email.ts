import "server-only";
import {guestAdmin} from "./external-guest";
import {SITE_ORIGIN} from "./seo";
const labels:Record<string,string>={member_joined:"New group members",rating:"Movie rating activity",library_added:"Shared library additions",watchlist_added:"Group watchlist additions",recommendation:"Movie recommendations",announcement:"Group announcements",movie_night_scheduled:"Movie nights scheduled",movie_night_changed:"Movie nights updated or cancelled"};
const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
type Batch={batch_id:string;recipient_id:string;group_id:string};
type Count={kind:string;total:number|string};
export async function sendGroupEmails(actor?:string){
 const s=guestAdmin();
 if(!s||!process.env.RESEND_API_KEY)return {configured:false,sent:0,failed:0,skipped:0};
 const {data,error}=await (actor?s.rpc("omh_claim_instant_group_summaries",{p_actor:actor,p_limit:10}):s.rpc("omh_claim_group_summaries",{p_limit:10}));
 if(error)return {configured:true,sent:0,failed:1,skipped:0};
 let sent=0,failed=0,skipped=0;
 const jobs=(data??[]) as Batch[];
 for(let offset=0;offset<jobs.length;offset+=3){
 await Promise.all(jobs.slice(offset,offset+3).map(async b=>{
  const finish=async(result:"sent"|"skipped"|"retry")=>{
   const r=await s.rpc("omh_finish_group_summary",{p_batch:b.batch_id,p_result:result});
   if(r.error)throw Error("Summary state update failed");
   if(result==="sent")sent++;else if(result==="skipped")skipped++;
  };
  try{
   const [account,group]=await Promise.all([s.auth.admin.getUserById(b.recipient_id),s.from("family_groups").select("name").eq("id",b.group_id).maybeSingle()]);
   if(account.error||group.error)throw Error("Summary recipient lookup failed");
   const user=account.data.user;
   if(!user?.email||!user.email_confirmed_at||!group.data){await finish("skipped");return;}
   const counts=await s.rpc("omh_group_summary_counts",{p_batch:b.batch_id});
   if(counts.error)throw Error("Summary privacy check failed");
   const rows=((counts.data??[]) as Count[]).filter(r=>labels[r.kind]&&Number(r.total)>0);
   if(!rows.length){await finish("skipped");return;}
   const title=String(group.data.name);
   const url=SITE_ORIGIN+"/families/"+b.group_id;
   const settings=url+"/notifications";
   const html='<div style="background:#f6f1e7;padding:20px;font-family:Arial,sans-serif;color:#282321"><div style="max-width:560px;margin:auto;background:#fffdf8;padding:24px"><div style="background:#282321;color:#b69a65;text-align:center;padding:18px;font:26px Georgia,serif">Our Movie House</div><h1 style="color:#792f3b">Your family group summary</h1><h2>'+esc(title)+'</h2><p>Here is the latest shared activity in your group.</p><ul>'+rows.map(r=>'<li>'+esc(labels[r.kind])+': '+esc(String(r.total))+'</li>').join("")+'</ul><p><a style="background:#792f3b;color:white;padding:14px 20px;display:inline-block;text-decoration:none" href="'+esc(url)+'">Visit your family group</a></p><p>Sign in to view shared details. Private ratings and personal collection details are not included in this email.</p><hr><p style="font-size:12px"><a href="'+esc(settings)+'">Change or turn off this group’s emails</a></p></div></div>';
   const res=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"omh-group-summary-"+b.batch_id},body:JSON.stringify({from:process.env.MONTHLY_EMAIL_FROM||"Our Movie House <no-reply@auth.ourmoviehouse.com>",to:[user.email],subject:"Our Movie House — Family group activity summary",html,text:title+" — Family group activity\n\n"+rows.map(r=>labels[r.kind]+": "+r.total).join("\n")+"\n\nVisit your group: "+url+"\n\nChange or turn off group emails: "+settings}),signal:AbortSignal.timeout(8000)});
   if(!res.ok)throw Error("Summary email rejected");
   await finish("sent");
  }catch{failed++;try{await finish("retry");}catch{}}
 }));
 }
 return {configured:true,sent,failed,skipped};
}
