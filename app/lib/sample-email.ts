import "server-only";
import {guestAdmin} from "./external-guest";
import {SITE_ORIGIN,imageUrl} from "./seo";
type Job={id:string;user_id:string;kind:string;attempts:number};
const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
const templates:Record<string,[string,string,string,string]>={
 member_invite:["You're invited!","You have a new movie night invitation. Sign in to review the details and RSVP.","View Invitation & RSVP","/events"],
 external_invite:["You're invited!","Join us for a movie night! No membership required to respond. Calendar options are on the actual private invitation page.","Visit Our Movie House","/"],
 reminder:["Movie Night Coming Up","Your movie night is coming up soon. Review the details and your RSVP.","Review Event & RSVP","/events"],
 event_changed:["Movie Night Updated","The details of your movie night have changed. Sign in to review the updated information and RSVP.","Review Updated Event","/events"],
 event_cancelled:["Movie Night Cancelled","A movie night you were invited to has been cancelled. Sign in for details.","View Events","/events"],
 friend_request:["New friend request","A member has requested to connect with you.","View Friend Requests","/friends"],
 family_invitation:["Family group invitation","You have a new family group invitation. Sign in to review it.","View Invitations","/families"],
 group_summary:["Your family group summary","Sample family group: 2 new members, 3 movie ratings, 1 shared library addition, 2 watchlist additions, 1 recommendation and 1 announcement.","Visit Your Family Groups","/families"],
 monthly_vote:["Voting is open","Cast your vote for Movie of the Month.","View Movie of the Month","/movie-of-the-month"],
 rsvp:["Movie night RSVP","A guest has updated their response to your movie night.","View Events","/events"]
};
export async function sendSampleEmails(actor?:string){
 const s=guestAdmin();
 if(!s||!process.env.RESEND_API_KEY)return {configured:false,sent:0,failed:0,skipped:0};
 const {data,error}=await s.rpc("omh_claim_sample_emails",{p_user:actor??null});
 if(error)return {configured:true,sent:0,failed:1,skipped:0};
 const jobs=(data??[]) as Job[];
 if(!jobs.length)return {configured:true,sent:0,failed:0,skipped:0};
 const film=await s.from("movies").select("title,release_year,poster_url").eq("title","Casablanca").limit(1).maybeSingle();
 const title=film.data?.title??"Casablanca",poster=imageUrl(film.data?.poster_url);
 const when="Saturday, December 12, 2026 at 7:00 PM Eastern (example)";
 let sent=0,failed=0,skipped=0;
 for(let i=0;i<jobs.length;i+=2){
 await Promise.all(jobs.slice(i,i+2).map(async job=>{
 const finish=async(result:"sent"|"skipped"|"retry")=>{
 const r=await s.rpc("omh_finish_sample_email",{p_id:job.id,p_attempt:job.attempts,p_result:result});
 if(r.error)throw Error("Sample status update failed");
 if(result==="sent")sent++;else if(result==="skipped")skipped++;
 };
 try{
 const [account,admin]=await Promise.all([s.auth.admin.getUserById(job.user_id),s.from("omh_catalog_admins").select("user_id").eq("user_id",job.user_id).maybeSingle()]);
 if(account.error||admin.error)throw Error("Sample recipient lookup failed");
 const user=account.data.user,t=templates[job.kind];
 if(!user?.email||!user.email_confirmed_at||!admin.data||!t){await finish("skipped");return;}
 const [heading,body,button,path]=t;
 const event=["member_invite","external_invite","reminder","event_changed","event_cancelled"].includes(job.kind);
 const url=SITE_ORIGIN+path,settings=SITE_ORIGIN+"/notifications/email";
 const sample="SAMPLE — administrator preview only. No actual event, invitation or vote has been created.";
 const html='<div style="background:#f6f1e7;padding:20px;font-family:Arial,sans-serif;color:#282321"><div style="max-width:560px;margin:auto;background:#fffdf8;padding:24px"><div style="background:#282321;color:#b69a65;padding:20px;text-align:center;font:26px Georgia,serif">Our Movie House</div><p style="background:#f6f1e7;padding:10px">'+esc(sample)+'</p><h1 style="color:#792f3b;font-family:Georgia,serif">'+esc(heading)+'</h1>'+(event?((poster?'<img src="'+esc(poster)+'" width="180" alt="Movie poster" style="display:block;margin:16px auto;max-width:100%;height:auto">':"")+'<h2>'+esc(title)+' Movie Night</h2><p>'+esc(when)+'</p>'):"")+'<p>'+esc(body)+'</p><p><a style="display:inline-block;background:#792f3b;color:white;padding:14px 20px;text-decoration:none" href="'+esc(url)+'">'+esc(button)+'</a></p>'+(job.kind==="external_invite"?'<p><a href="'+esc(SITE_ORIGIN+"/login#auth-register")+'">Create a free Our Movie House account</a></p>':"")+'<hr><p style="font-size:12px"><a href="'+esc(settings)+'">Manage email preferences</a></p></div></div>';
 const res=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"omh-sample-"+job.id},body:JSON.stringify({from:process.env.MONTHLY_EMAIL_FROM||"Our Movie House <no-reply@auth.ourmoviehouse.com>",to:[user.email],subject:"[SAMPLE] Our Movie House — "+heading,html,text:sample+"\n\n"+heading+"\n"+(event?title+" Movie Night\n"+when+"\n":"")+body+"\n\n"+url+"\n\n"+settings}),signal:AbortSignal.timeout(8000)});
 if(!res.ok)throw Error("Sample provider rejected request");
 await finish("sent");
 }catch{failed++;try{await finish("retry");}catch{}}
 }));
 }
 return {configured:true,sent,failed,skipped};
}
