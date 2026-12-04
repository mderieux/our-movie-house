import "server-only";
import {createClient} from "@supabase/supabase-js";
import {SITE_ORIGIN} from "./seo";
const categories={
 movie_night:["movie_night_email","Movie night invitation","You have a new movie night invitation. Sign in to view details and RSVP.","/events"],
 event_cancelled:["movie_night_email","Movie night cancelled","A movie night you were invited to has been cancelled. Sign in for details.","/events"],
 family_invitation:["family_invitation_email","Family group invitation","You have a new family group invitation. Sign in to review it.","/families"],
 friend_request:["friend_request_email","New friend request","A member has requested to connect with you.","/friends"],
 event_rsvp:["event_rsvp_email","Movie night RSVP","A guest has updated their response to your movie night.","/events"]
} as const;
type Kind=keyof typeof categories;
type Job={id:string;user_id:string;kind:Kind;source_key:string;attempts:number};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function directEmailConfigured(){return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY&&process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.RESEND_API_KEY);}
export async function sendDirectEmails(scope?:{event:string;kind:"movie_night"|"event_cancelled"|"event_rsvp"}){
 if(!directEmailConfigured())return {configured:false,sent:0,failed:0,skipped:0};
 const s=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,{auth:{autoRefreshToken:false,persistSession:false}});
 const {data,error}=await (scope?s.rpc("omh_claim_event_emails",{p_event:scope.event,p_kind:scope.kind,p_limit:12}):s.rpc("omh_claim_direct_emails",{p_limit:12}));
 if(error)return {configured:true,sent:0,failed:1,skipped:0};
 let sent=0,failed=0,skipped=0;
 for(let offset=0;offset<(data??[]).length;offset+=3){
 await Promise.all(((data??[]) as Job[]).slice(offset,offset+3).map(async job=>{
 const finish=async(state:"sent"|"skipped")=>{
 const r=await s.from("omh_direct_email_outbox").update({state,lease_until:null,...(state==="sent"?{sent_at:new Date().toISOString()}:{})}).eq("id",job.id).eq("state","pending").eq("attempts",job.attempts);
 if(r.error)throw Error("Outbox update failed");
 if(state==="sent")sent++;else skipped++;
 };
 try{
 const config=categories[job.kind];
 if(!config){await finish("skipped");return;}
 const [key,title,body,target]=config;
 const [pref,account]=await Promise.all([s.from("omh_direct_email_preferences").select("movie_night_email,family_invitation_email,friend_request_email,event_rsvp_email").eq("user_id",job.user_id).maybeSingle(),s.auth.admin.getUserById(job.user_id)]);
 if(pref.error||account.error)throw Error("Recipient lookup failed");
 const user=account.data.user;
 if(!pref.data?.[key]||!user?.email||!user.email_confirmed_at){await finish("skipped");return;}
 const parts=job.source_key.split(":");
 if(!uuid.test(parts[0])){await finish("skipped");return;}
 let eligible=false;
 if(job.kind==="movie_night"||job.kind==="event_cancelled"){
 const [event,invite]=await Promise.all([s.from("movie_nights").select("cancelled,starts_at").eq("id",parts[0]).maybeSingle(),s.from("movie_night_invitations").select("response").eq("event_id",parts[0]).eq("invitee_id",job.user_id).maybeSingle()]);
 if(event.error||invite.error)throw Error("Event lookup failed");
 eligible=Boolean(event.data&&invite.data&&(job.kind==="event_cancelled"?event.data.cancelled:!event.data.cancelled&&Date.parse(event.data.starts_at)>Date.now()&&invite.data.response==="pending"));
 }else if(job.kind==="family_invitation"){
 const r=await s.from("family_group_invitations").select("invited_email,expires_at,accepted_at,revoked_at,declined_at").eq("id",parts[0]).maybeSingle();
 if(r.error)throw Error("Invitation lookup failed");
 eligible=Boolean(r.data&&r.data.invited_email.toLowerCase()===user.email.toLowerCase()&&!r.data.accepted_at&&!r.data.revoked_at&&!r.data.declined_at&&Date.parse(r.data.expires_at)>Date.now());
 }else if(job.kind==="friend_request"){
 const r=await s.from("friend_requests").select("status").eq("id",parts[0]).eq("to_user_id",job.user_id).maybeSingle();
 if(r.error)throw Error("Friend request lookup failed");
 eligible=r.data?.status==="pending";
 }else if(job.kind==="event_rsvp"&&parts.length===3&&uuid.test(parts[1])){
 const r=await s.from("movie_night_invitations").select("response").eq("event_id",parts[0]).eq("invitee_id",parts[1]).eq("host_id",job.user_id).maybeSingle();
 if(r.error)throw Error("RSVP lookup failed");
 eligible=r.data?.response===parts[2];
 }
 if(!eligible){await finish("skipped");return;}
 const latest=await s.from("omh_direct_email_preferences").select("movie_night_email,family_invitation_email,friend_request_email,event_rsvp_email").eq("user_id",job.user_id).maybeSingle();
 if(latest.error)throw Error("Preference lookup failed");
 if(!latest.data?.[key]){await finish("skipped");return;}
 const origin=new URL(SITE_ORIGIN).origin;
 const settings=origin+"/notifications/email";
 const unsubscribe=settings+"?category="+key;
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"omh-direct-"+job.id},body:JSON.stringify({from:process.env.MONTHLY_EMAIL_FROM||"Our Movie House <no-reply@auth.ourmoviehouse.com>",to:[user.email],subject:"Our Movie House — "+title,text:body+"\n\nView details: "+origin+target+"\n\nTurn off this type of email: "+unsubscribe+"\nManage email preferences: "+settings+"\n\nSign in to confirm your preferences. Website notifications remain available."}),signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error("Mail provider rejected request");
 await finish("sent");
 }catch{
 failed++;
 await s.from("omh_direct_email_outbox").update({lease_until:null,next_attempt_at:new Date(Date.now()+30*60*1000).toISOString()}).eq("id",job.id).eq("state","pending").eq("attempts",job.attempts);
 }
 }));
 }
 return {configured:true,sent,failed,skipped};
}
