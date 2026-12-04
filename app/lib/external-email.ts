import "server-only";
import {createHash,createHmac} from "node:crypto";
import {guestAdmin} from "./external-guest";
import {SITE_ORIGIN,imageUrl} from "./seo";

type Job={id:string;guest_id:string;kind:string;attempts:number};
const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
export function externalEmailConfigured(){
 return Boolean(process.env.EXTERNAL_EMAIL_ENABLED==="true"&&process.env.EXTERNAL_GUEST_TOKEN_SECRET&&process.env.EXTERNAL_GUEST_TOKEN_SECRET.length>=32&&process.env.RESEND_API_KEY&&process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.SUPABASE_SERVICE_ROLE_KEY);
}
export async function sendExternalEmails(eventId?:string){
 const s=guestAdmin(),secret=process.env.EXTERNAL_GUEST_TOKEN_SECRET;
 if(!s||!secret||!externalEmailConfigured())return {configured:false,sent:0,failed:0,skipped:0};
 const {data,error}=await s.rpc("omh_claim_external_emails",{p_event:eventId??null,p_limit:10});
 if(error)return {configured:true,sent:0,failed:1,skipped:0};
 let sent=0,failed=0,skipped=0;
 const jobs=(data??[]) as Job[];
 for(let offset=0;offset<jobs.length;offset+=3){
 await Promise.all(jobs.slice(offset,offset+3).map(async job=>{
  const finish=async(state:"sent"|"skipped")=>{
   const {error}=await s.from("omh_external_invitation_delivery").update({state,lease_until:null,...(state==="sent"?{sent_at:new Date().toISOString()}:{})}).eq("id",job.id).eq("attempts",job.attempts).eq("state","pending");
   if(error)throw Error("Delivery status update failed");
   if(state==="sent")sent++;else skipped++;
  };
  try{
   const {data:guest,error:ge}=await s.from("omh_external_movie_night_guests").select("id,event_id,email,message,response,revoked_at,last_invited_at").eq("id",job.guest_id).maybeSingle();
   if(ge)throw Error("Guest lookup failed");
   if(!guest||guest.revoked_at){await finish("skipped");return;}
   const [event,suppressed]=await Promise.all([
    s.from("movie_nights").select("id,title,starts_at,cancelled,movie_id,host_id").eq("id",guest.event_id).maybeSingle(),
    s.from("omh_external_invitation_suppressions").select("email").eq("email",guest.email).maybeSingle()
   ]);
   if(event.error||suppressed.error)throw Error("Event or suppression lookup failed");
   if(!event.data||suppressed.data){await finish("skipped");return;}
   const e=event.data;
   const cancel=job.kind==="cancellation";
   if(cancel?!e.cancelled:e.cancelled||Date.parse(e.starts_at)<=Date.now()){await finish("skipped");return;}
   if(job.kind==="invitation"&&guest.response!=="pending"){await finish("skipped");return;}
   if(job.kind==="reminder"&&(!["going","maybe","pending"].includes(guest.response)||Date.parse(e.starts_at)>Date.now()+86400000)){await finish("skipped");return;}
   if(!["invitation","event_changed","reminder","cancellation"].includes(job.kind)){await finish("skipped");return;}
   const {data:allowed,error:ae}=await s.rpc("omh_external_email_allowed",{p_email:guest.email});
   if(ae)throw Error("Recipient preference lookup failed");
   if(allowed!==true){await finish("skipped");return;}
   const token=createHmac("sha256",secret).update("omh-external-guest-v1:"+guest.id).digest("hex");
   const hash=createHash("sha256").update(token).digest("hex");
   const expiry=new Date(Math.max(Date.parse(e.starts_at)+30*86400000,Date.now()+7*86400000)).toISOString();
   const cred=await s.from("omh_external_guest_credentials").upsert({guest_id:guest.id,token_hash:hash,expires_at:expiry},{onConflict:"guest_id"});
   if(cred.error)throw Error("Invitation credential unavailable");
   const [film,host]=await Promise.all([s.from("movies").select("title,poster_url,runtime_minutes").eq("id",e.movie_id).maybeSingle(),s.from("profiles").select("display_name").eq("id",e.host_id).maybeSingle()]);
   if(film.error||host.error)throw Error("Movie or host lookup failed");
   const link=SITE_ORIGIN+"/events/guest/"+token;
   const signup=SITE_ORIGIN+"/login#auth-register";
   const poster=imageUrl(film.data?.poster_url);
   const heading=cancel?"Movie Night Cancelled":job.kind==="event_changed"?"Movie Night Updated":job.kind==="reminder"?"Movie Night Reminder":"You're Invited!";
   const when=new Date(e.starts_at).toUTCString();
   const body=heading+"\n"+e.title+"\n"+(film.data?.title??"Movie night")+"\n"+when+"\nHosted by "+(host.data?.display_name??"Our Movie House member");
   const html='<div style="background:#f6f1e7;padding:20px;font-family:Arial;color:#282321"><div style="max-width:560px;margin:auto;background:#fffdf8;padding:24px"><div style="background:#282321;color:#b69a65;padding:20px;text-align:center;font:26px Georgia,serif">Our Movie House</div><h1 style="color:#792f3b">'+esc(heading)+'</h1>'+(poster?'<img src="'+esc(poster)+'" alt="Movie poster" width="180" style="height:auto;max-width:100%;display:block;margin:16px auto">':"")+'<h2>'+esc(e.title)+'</h2><p>'+esc(film.data?.title??"Movie night")+'</p><p>'+esc(when)+' (UTC — see your local time on the invitation page)</p><p>Hosted by '+esc(host.data?.display_name??"Our Movie House member")+'</p><p><a style="background:#792f3b;color:white;padding:14px 20px;text-decoration:none;display:inline-block" href="'+esc(link)+'">'+(cancel?"View cancellation":"View invitation &amp; RSVP")+'</a></p><p>No membership required to respond. Calendar options and private details are on the invitation page.</p><p><a href="'+esc(signup)+'">Create a free Our Movie House account</a></p><hr><p style="font-size:12px">To stop receiving future external invitations, <a href="'+esc(link)+'">open your invitation and use Email preferences</a>. Keep your private invitation link secure.</p></div></div>';
   const {data:stillAllowed,error:se}=await s.rpc("omh_external_email_allowed",{p_email:guest.email});
   if(se)throw Error("Recipient preference recheck failed");
   if(stillAllowed!==true){await finish("skipped");return;}
   const res=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"omh-external-"+job.id},body:JSON.stringify({from:process.env.MONTHLY_EMAIL_FROM||"Our Movie House <no-reply@auth.ourmoviehouse.com>",to:[guest.email],subject:"Our Movie House — "+heading,html,text:body+"\n\nPrivate invitation and RSVP: "+link+"\n\nJoin free: "+signup+"\n\nTo stop future external invitations, open your invitation and use Email preferences."}),signal:AbortSignal.timeout(8000)});
   if(!res.ok)throw Error("Email provider rejected delivery");
   if(job.kind==="invitation"){
    const {error}=await s.from("omh_external_movie_night_guests").update({last_invited_at:new Date().toISOString()}).eq("id",guest.id);
    if(error)throw Error("Invitation timestamp update failed");
   }
   await finish("sent");
  }catch{
   failed++;
   await s.from("omh_external_invitation_delivery").update({state:job.attempts>=6?"failed":"pending",lease_until:null,next_attempt_at:new Date(Date.now()+30*60000).toISOString()}).eq("id",job.id).eq("attempts",job.attempts).eq("state","pending");
  }
 }));
 }
 return {configured:true,sent,failed,skipped};
}
