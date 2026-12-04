import "server-only";
import {createClient,type SupabaseClient} from "@supabase/supabase-js";
import {SITE_ORIGIN} from "./seo";
const categories={
 movie_night:["movie_night_email","Movie night invitation","You have a new movie night invitation. Sign in to view details and RSVP.","/events"],
 event_reminder:["movie_night_email","Upcoming movie night","Your movie night is coming up soon. Sign in to review the details and your RSVP.","/events"],
 event_changed:["movie_night_email","Movie night updated","The details of your movie night have changed. Sign in to review the updated information and RSVP.","/events"],
 event_cancelled:["movie_night_email","Movie night cancelled","A movie night you were invited to has been cancelled. Sign in for details.","/events"],
 family_invitation:["family_invitation_email","Family group invitation","You have a new family group invitation. Sign in to review it.","/families"],
 friend_request:["friend_request_email","New friend request","A member has requested to connect with you.","/friends"],
 event_rsvp:["event_rsvp_email","Movie night RSVP","A guest has updated their response to your movie night.","/events"]
} as const;
type Kind=keyof typeof categories|"family_nomination";
type Job={id:string;user_id:string;kind:Kind;source_key:string;attempts:number};
const escapeHtml=(value:string)=>value.replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]??ch));
const safePoster=(value:unknown,origin:string)=>{if(typeof value!=="string"||!value.trim())return "";try{const url=new URL(value,origin);return url.protocol==="https:"&&!url.username&&!url.password?url.href:"";}catch{return "";}};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function directEmailConfigured(){return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY&&process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.RESEND_API_KEY);}

async function sendNominationEmail(s:SupabaseClient,job:Job){
 if(!uuid.test(job.source_key))return false;
 const nomination=await s.from("omh_family_nominations").select("id,group_id,movie_id,nominated_by,closed").eq("id",job.source_key).maybeSingle();
 if(nomination.error)throw Error("Nomination lookup failed");
 const n=nomination.data;
 if(!n||n.closed||n.nominated_by===job.user_id)return false;
 const [member,pref,account,group,film,nominator]=await Promise.all([
 s.from("family_group_members").select("id").eq("group_id",n.group_id).eq("user_id",job.user_id).maybeSingle(),
 s.from("omh_group_email_preferences").select("nomination_email").eq("group_id",n.group_id).eq("user_id",job.user_id).maybeSingle(),
 s.auth.admin.getUserById(job.user_id),
 s.from("family_groups").select("name").eq("id",n.group_id).maybeSingle(),
 s.from("movies").select("title,release_year,synopsis,runtime_minutes,mpaa_rating,genre_1,genre_2,commons_image_credit").eq("id",n.movie_id).maybeSingle(),
 n.nominated_by?s.from("profiles").select("display_name").eq("id",n.nominated_by).maybeSingle():Promise.resolve({data:null,error:null})
 ]);
 if(member.error||pref.error||account.error||group.error||film.error||nominator.error)throw Error("Nomination details lookup failed");
 const user=account.data.user,f=film.data;
 if(!member.data||!pref.data?.nomination_email||!user?.email||!user.email_confirmed_at||!group.data||!f)return false;
 const origin=new URL(SITE_ORIGIN).origin;
 const url=origin+"/families/"+n.group_id+"?familyNight=1&nomination="+n.id+"#nomination-"+n.id;
 const settings=origin+"/families/"+n.group_id+"/notifications";
 const title=String(f.title)+(f.release_year?" ("+f.release_year+")":"");
 const nominatedBy=nominator.data?.display_name||"A family member";
 const details=[f.runtime_minutes?f.runtime_minutes+" minutes":"",f.mpaa_rating,[f.genre_1,f.genre_2].filter(Boolean).join(" / ")].filter(Boolean).join(" · ");
 const intro=String(f.synopsis??"").replace(/[*_]/g,"").split(/\n/)[0].trim();
 const firstSentence=intro.match(/^.{1,360}?[.!?](?=\s|$)/)?.[0]??"";
 const preview=firstSentence.length>=35?firstSentence:"";
 const credit=f.commons_image_credit;
 const poster=credit?.checked_at&&/^(public domain|cc0)/i.test(String(credit?.license??""))?safePoster(credit.url,origin):"";
 const posterCredit=poster&&safePoster(credit?.source,origin)?'<p style="font-size:11px;color:#665"><a href="'+escapeHtml(safePoster(credit.source,origin))+'">Poster source and rights information</a></p>':"";
 const html='<div style="background:#f6f1e7;padding:20px;font-family:Arial,sans-serif;color:#282321"><div style="max-width:560px;margin:auto;background:#fffdf8;padding:24px"><div style="background:#282321;color:#b69a65;text-align:center;padding:18px;font:26px Georgia,serif">Our Movie House</div><h1 style="color:#792f3b">A movie has been nominated!</h1><p>'+escapeHtml(nominatedBy)+' nominated a film for '+escapeHtml(String(group.data.name))+'.</p>'+(poster?'<img src="'+escapeHtml(poster)+'" alt="'+escapeHtml(title)+' poster" width="180" style="display:block;max-width:100%;height:auto;margin:16px auto">'+posterCredit:"")+'<h2 style="color:#792f3b">'+escapeHtml(title)+'</h2><p>'+escapeHtml(details)+'</p>'+(preview?'<p>'+escapeHtml(preview)+'</p>':"")+'<p>Join the conversation and vote for films you would enjoy watching together.</p><p><a style="display:inline-block;background:#792f3b;color:#fff;padding:14px 20px;text-decoration:none" href="'+escapeHtml(url)+'">View Nomination &amp; Vote</a></p><p>Sign in to vote. No vote is cast by opening this email.</p><hr><p style="font-size:12px"><a href="'+escapeHtml(settings)+'">Manage or turn off nomination emails for this group</a></p></div></div>';
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"omh-direct-"+job.id},body:JSON.stringify({from:process.env.MONTHLY_EMAIL_FROM||"Our Movie House <no-reply@auth.ourmoviehouse.com>",to:[user.email],subject:"Our Movie House — New family movie nomination",html,text:nominatedBy+" nominated "+title+" for "+group.data.name+".\n"+details+"\n"+preview+"\n\nView Nomination & Vote: "+url+"\n\nManage group nomination emails: "+settings}),signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error("Nomination email rejected");
 return true;
}

export async function sendDirectEmails(scope?:{event:string;kind:"movie_night"|"event_cancelled"|"event_rsvp"|"event_changed"}|{source:string;kind:"friend_request"|"family_invitation"|"family_nomination"}){
 if(!directEmailConfigured())return {configured:false,sent:0,failed:0,skipped:0};
 const s=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,{auth:{autoRefreshToken:false,persistSession:false}});
 const {data,error}=await (scope?("source" in scope?s.rpc("omh_claim_social_invitation_emails",{p_source:scope.source,p_kind:scope.kind}):s.rpc("omh_claim_event_emails",{p_event:scope.event,p_kind:scope.kind,p_limit:12})):s.rpc("omh_claim_direct_emails",{p_limit:12}));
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
 if(job.kind==="family_nomination"){await finish(await sendNominationEmail(s,job)?"sent":"skipped");return;}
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
 let eventInfo:{title:string;starts_at:string;movie_id:string}|null=null;
 if(job.kind==="movie_night"||job.kind==="event_cancelled"||job.kind==="event_changed"||job.kind==="event_reminder"){
 const [event,invite]=await Promise.all([s.from("movie_nights").select("cancelled,starts_at,title,movie_id,host_id").eq("id",parts[0]).maybeSingle(),s.from("movie_night_invitations").select("response").eq("event_id",parts[0]).eq("invitee_id",job.user_id).maybeSingle()]);
 if(event.error||invite.error)throw Error("Event lookup failed");
 if(event.data)eventInfo=event.data;
 eligible=Boolean(event.data&&(invite.data||(job.kind==="event_changed"&&event.data.host_id===job.user_id))&&(job.kind==="event_cancelled"?event.data.cancelled:!event.data.cancelled&&Date.parse(event.data.starts_at)>Date.now()&&(job.kind==="event_changed"||(job.kind==="event_reminder"?(["going","maybe","pending"].includes(invite.data?.response??"")&&parts.length===3&&parts[1]==="reminder"&&Number.isFinite(Number(parts[2]))&&Math.abs(Number(parts[2])*1000-Date.parse(event.data.starts_at))<1&&Date.parse(event.data.starts_at)<=Date.now()+86400000):invite.data?.response==="pending"))));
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
 let html:string|undefined;
 if((job.kind==="movie_night"||job.kind==="event_changed"||job.kind==="event_reminder")&&eventInfo){
 const film=await s.from("movies").select("title,poster_url").eq("id",eventInfo.movie_id).maybeSingle();
 const poster=safePoster(film.data?.poster_url,origin);
 const eventUrl=origin+"/events#event-"+parts[0];
 const when=new Date(eventInfo.starts_at).toUTCString();
 html='<div style="background:#f6f1e7;padding:24px;font-family:Arial,sans-serif;color:#282321"><div style="max-width:560px;margin:auto;background:#fffdf8;padding:24px"><div style="background:#282321;color:#b69a65;text-align:center;padding:20px;font-family:Georgia,serif;font-size:26px">Our Movie House</div><h1 style="color:#792f3b;font-family:Georgia,serif">'+ (job.kind==="event_changed"?"Movie Night Updated":job.kind==="event_reminder"?"Movie Night Coming Up":"You’re invited!") +'</h1>'+(poster?'<img src="'+escapeHtml(poster)+'" alt="'+escapeHtml(film.data?.title??"Movie")+' poster" width="180" style="display:block;max-width:100%;height:auto;margin:16px auto;border-radius:5px">':"")+'<h2 style="color:#792f3b">'+escapeHtml(eventInfo.title)+'</h2><p>'+escapeHtml(film.data?.title??"Movie night")+'</p><p>'+escapeHtml(when)+' (UTC — view your local time on the site)</p><p>'+escapeHtml(body)+'</p><p><a style="display:inline-block;background:#792f3b;color:#fff;padding:14px 20px;text-decoration:none" href="'+escapeHtml(eventUrl)+'">'+ (job.kind==="event_changed"?"Review Updated Event":job.kind==="event_reminder"?"Review Event &amp; RSVP":"View Invitation &amp; RSVP") +'</a></p><p>Calendar options and private event details are available on the event page.</p><hr style="border:0;border-top:1px solid #b69a65"><p style="font-size:12px"><a href="'+escapeHtml(unsubscribe)+'">Turn off this type of email</a> · <a href="'+escapeHtml(settings)+'">Manage email preferences</a></p></div></div>';
 }
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"omh-direct-"+job.id},body:JSON.stringify({from:process.env.MONTHLY_EMAIL_FROM||"Our Movie House <no-reply@auth.ourmoviehouse.com>",to:[user.email],subject:"Our Movie House — "+title,...(html?{html}:{}),text:body+"\n\nView details: "+origin+target+(target==="/events"?"#event-"+parts[0]:"")+"\n\nTurn off this type of email: "+unsubscribe+"\nManage email preferences: "+settings+"\n\nSign in to confirm your preferences. Website notifications remain available."}),signal:AbortSignal.timeout(8000)});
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
