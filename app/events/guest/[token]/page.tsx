import Link from "next/link";
import {redirect} from "next/navigation";
import {resolveGuest} from "../../../lib/external-guest";
import {EventTime} from "../../EventTime";
import BeyondTheScreen from "../../BeyondTheScreen";
import GuestRoster,{type GuestRow} from "../../GuestRoster";
import EventDiscussion,{type EventComment} from "../../EventDiscussion";
import {imageUrl} from "../../../lib/seo";
export const dynamic="force-dynamic";
export const metadata={title:"Movie Night Invitation | Our Movie House",robots:{index:false,follow:false},referrer:"no-referrer" as const};

async function respond(form:FormData){
 "use server";
 const token=String(form.get("token")??""),response=String(form.get("response")??"");
 const r=await resolveGuest(token);
 if(!r||!["going","maybe","declined"].includes(response)||r.event.cancelled||Date.parse(r.event.starts_at)<=Date.now())redirect("/events/guest/unavailable");
 const {error,data}=await r.s.from("omh_external_movie_night_guests").update({response,responded_at:new Date().toISOString()}).eq("id",r.guest.id).is("revoked_at",null).select("id").maybeSingle();
 redirect("/events/guest/"+token+(error||!data?"?error=1":"?saved=1"));
}
async function optOut(form:FormData){
 "use server";
 const token=String(form.get("token")??"");
 const r=await resolveGuest(token);
 if(!r)redirect("/events/guest/unavailable");
 const {error}=await r.s.from("omh_external_invitation_suppressions").upsert({email:r.guest.email},{onConflict:"email",ignoreDuplicates:true});
 redirect("/events/guest/"+token+(error?"?error=1":"?unsubscribed=1"));
}
async function postGuestComment(form:FormData){
 "use server";
 const token=String(form.get("token")??""),body=String(form.get("body")??"").trim();
 const r=await resolveGuest(token);if(!r)redirect("/events/guest/unavailable");
 if(!body||body.length>2000)redirect("/events/guest/"+token+"?error=1#discussion-"+r.event.id);
 const {error}=await r.s.rpc("omh_post_guest_event_comment",{p_event:r.event.id,p_guest:r.guest.id,p_body:body});
 redirect("/events/guest/"+token+(error?"?error=1":"")+"#discussion-"+r.event.id);
}
async function removeGuestComment(form:FormData){
 "use server";
 const token=String(form.get("token")??""),comment=String(form.get("commentId")??"");
 const r=await resolveGuest(token);if(!r)redirect("/events/guest/unavailable");
 if(!/^[0-9a-f-]{36}$/i.test(comment)||form.get("confirm")!=="yes")redirect("/events/guest/"+token+"?error=1#discussion-"+r.event.id);
 const {data,error}=await r.s.rpc("omh_remove_guest_event_comment",{p_event:r.event.id,p_guest:r.guest.id,p_comment:comment});
 redirect("/events/guest/"+token+(error||data!==true?"?error=1":"")+"#discussion-"+r.event.id);
}
export default async function GuestInvitation({params,searchParams}:{params:Promise<{token:string}>;searchParams:Promise<{saved?:string;error?:string;unsubscribed?:string}>}){
 const {token}=await params,q=await searchParams;
 const r=await resolveGuest(token);
 if(!r)return <main className="account-page"><div className="account-shell account-shell-narrow"><h1>Invitation unavailable</h1><p>This invitation is invalid, expired or has been revoked. Ask your host for a new invitation.</p><Link href="/">Visit Our Movie House</Link></div></main>;
 const {s,guest,event}=r;
 const [film,host,suppression]=await Promise.all([s.from("movies").select("title,poster_url,runtime_minutes,genre_1,genre_2,major_themes,central_message").eq("id",event.movie_id).maybeSingle(),s.from("profiles").select("display_name").eq("id",event.host_id).maybeSingle(),s.from("omh_external_invitation_suppressions").select("email").eq("email",guest.email).maybeSingle()]);
 const roster=await s.rpc("omh_external_movie_night_roster",{p_guest:guest.id});
 const thread=await s.rpc("omh_guest_event_thread",{p_event:event.id,p_guest:guest.id});
 const poster=imageUrl(film.data?.poster_url);
 const active=!event.cancelled&&Date.parse(event.starts_at)>Date.now();
 const start=new Date(event.starts_at),runtime=Number(film.data?.runtime_minutes)||120,end=new Date(start.getTime()+Math.min(600,Math.max(1,runtime))*60000);
 const stamp=(d:Date)=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
 const google="https://calendar.google.com/calendar/render?"+new URLSearchParams({action:"TEMPLATE",text:event.title,dates:stamp(start)+"/"+stamp(end),details:"Movie night with Our Movie House. Contact your host for current details."});
 const outlook="https://outlook.live.com/calendar/0/deeplink/compose?"+new URLSearchParams({subject:event.title,startdt:start.toISOString(),enddt:end.toISOString()});
 return <main className="account-page omh-community-page omh-events-page"><div className="account-shell account-shell-narrow">
 <div className="eyebrow">Our Movie House · Enjoy cinema together</div><h1 className="omh-page-title">{event.title}</h1>
 {q.saved&&<p role="status" className="account-alert account-success">Your RSVP has been saved.</p>}{q.error&&<p role="alert" className="account-alert account-error">Unable to save your request. Please try again.</p>}
 <section className="account-card omh-event-card"><div className="omh-event-hero">{poster&&<img src={poster} alt={(film.data?.title??"Movie")+" poster"} referrerPolicy="no-referrer" className="omh-event-poster"/>}<div className="omh-event-heading"><h2>You’re invited!</h2><p>{film.data?.title??"Movie night"}</p><p><EventTime value={event.starts_at}/></p><p>Hosted by {host.data?.display_name??"Our Movie House member"}</p></div></div>
 {event.cancelled?<p role="status">This movie night has been cancelled.</p>:<>{event.location&&<p style={{overflowWrap:"anywhere"}}><strong>Location:</strong> {event.location}</p>}{event.notes&&<p className="omh-event-notes">{event.notes}</p>}{guest.message&&<p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{guest.message}</p>}</>}
 <p className="omh-event-response"><strong>Your RSVP:</strong> {guest.response==="pending"?"Awaiting response":guest.response==="declined"?"Can’t go":guest.response==="going"?"Going":"Maybe"}</p>
 {active&&<><form action={respond} className="omh-event-rsvp"><input type="hidden" name="token" value={token}/>{[["going","Going"],["maybe","Maybe"],["declined","Can't Go"]].map(([value,label])=><button key={value} name="response" value={value} aria-pressed={guest.response===value} className={guest.response===value?"button-primary":"button-secondary"}>{label}</button>)}</form></>}
 <GuestRoster rows={(roster.data??[]) as GuestRow[]} error={Boolean(roster.error)}/>
 <EventDiscussion eventId={event.id} comments={(thread.data??[]) as EventComment[]} error={Boolean(thread.error)} closed={event.cancelled} post={postGuestComment} remove={removeGuestComment} token={token}/>
 <BeyondTheScreen eventId={event.id} movieId={event.movie_id} film={film.data} saved={event.discussion_questions} biblical={event.biblical_perspective}/>
 {active&&<><h3 style={{marginTop:20}}>Add to Calendar</h3><div className="omh-link-grid"><a href={google} target="_blank" rel="noopener noreferrer">Google Calendar</a><a href={outlook} target="_blank" rel="noopener noreferrer">Outlook Calendar</a><a href={"/events/guest/"+token+"/calendar"} download="our-movie-house-event.ics">Apple / other calendar (.ics)</a></div><p className="detail-muted">Calendar copies do not update automatically.</p></>}
 </section>
 <section className="account-card" style={{marginTop:16}}><h2>Join Our Movie House</h2><p>Discover movies, connect with friends and family, and build your own movie collection. Joining is free and not required to RSVP.</p><Link href="/login#auth-register" prefetch={false} className="button-primary">Create a free account</Link></section>
 <section className="account-card" style={{marginTop:16}}><h2>Email preferences</h2>{suppression.error?<p>Unable to load email preferences. Please try again later.</p>:suppression.data?<p role="status">You have opted out of future external invitations.</p>:<form action={optOut}><input type="hidden" name="token" value={token}/><p>You can stop future external movie night invitation emails to this address. This does not change your RSVP.</p><label style={{display:"flex",gap:8,alignItems:"center"}}><input type="checkbox" required/> Confirm that I want to stop receiving external invitations.</label><button className="button-secondary" style={{marginTop:12}}>Stop invitation emails</button></form>}</section>
 <p className="detail-muted">This is a private invitation. Do not share your invitation link.</p>
 </div></main>;
}
