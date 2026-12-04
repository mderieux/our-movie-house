"use server";
import { createClient } from "../lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import {sendGroupEmails} from "../lib/group-email";
function deliverGroupEvent(actor:string){after(async()=>{try{await sendGroupEmails(actor);}catch{console.error("Group event email processing failed");}});}
import { sendDirectEmails } from "../lib/direct-email";
import { sendExternalEmails,externalEmailConfigured } from "../lib/external-email";
function deliverExternal(event:string){after(async()=>{try{await sendExternalEmails(event);}catch{console.error("External guest email processing failed");}});}
function deliverEvent(event:string,kind:"movie_night"|"event_cancelled"|"event_rsvp"|"event_changed"){
 after(async()=>{try{await sendDirectEmails({event,kind});}catch{console.error("Movie night notification processing failed");}});
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}
function finish(message: string, error = false): never {
  revalidatePath("/events");
  redirect("/events?" + (error ? "error=" : "message=") + encodeURIComponent(message));
}
export async function createMovieNight(form: FormData) {
  const { supabase, user } = await requireUser();
  const movie = String(form.get("movieId") ?? "");
  const title = String(form.get("title") ?? "").trim();
  const starts = String(form.get("startsAt") ?? "");
  const location = String(form.get("location") ?? "").trim();
  const notes = String(form.get("notes") ?? "").trim();
  if (!uuid.test(movie) || !title || title.length > 120 || !Number.isFinite(Date.parse(starts)) || Date.parse(starts) <= Date.now() || location.length > 500 || notes.length > 1000) finish("Please choose a movie, event title and future date, and check the field lengths.", true);
  const group=String(form.get("familyGroupId")??"");
  if(group&&!uuid.test(group))finish("Choose a valid family group.",true);
  if(group){const {data,error}=await supabase.from("family_group_members").select("id").eq("group_id",group).eq("user_id",user.id).maybeSingle();if(error||!data)finish("Choose one of your current family groups.",true);}
  const friend = String(form.get("friend") ?? "");
  const { data: created, error } = await supabase.from("movie_nights").insert({host_id:user.id,movie_id:movie,title,starts_at:starts,location,notes,family_group_id:group||null}).select("id").single();
  if (error) finish("Unable to create movie night.", true);
  if(created?.id&&group)deliverGroupEvent(user.id);
  if (created?.id && uuid.test(friend) && friend!==user.id) {
    revalidatePath("/events");
    redirect("/events?"+new URLSearchParams({message:"Movie night created! Review and send your invitation below.",event:created.id,friend})+"#event-"+created.id);
  }
  if(created?.id){revalidatePath("/events");redirect("/events?"+new URLSearchParams({message:"Movie night created! Invite friends or family group members below.",event:created.id})+"#event-"+created.id);}
  finish("Movie night created! Invite friends or family group members below.");
}
export async function inviteToMovieNight(form: FormData) {
  const { supabase, user } = await requireUser();
  const event = String(form.get("eventId") ?? "");
  const ids = [...new Set(form.getAll("friendId").map(String))];
  if (!uuid.test(event) || !ids.length || ids.length > 100 || ids.some(id => !uuid.test(id) || id === user.id)) finish("Choose at least one valid guest.", true);
  const {data:current,error:lookupError}=await supabase.from("movie_nights").select("host_id").eq("id",event).eq("cancelled",false).gt("starts_at",new Date().toISOString()).maybeSingle();
  if(lookupError||!current)finish("This movie night is unavailable.",true);
  if(ids.includes(current.host_id))finish("The event owner does not need an invitation.",true);
  const { error } = await supabase.from("movie_night_invitations").insert(ids.map(id => ({event_id:event,host_id:current.host_id,invitee_id:id})));
  if (error) finish(error.code === "23505" ? "One of these guests has already been invited. Refresh and try again." : error.code === "42501" ? "Only the owner or an assigned co-host can invite their current friends or family group members to an upcoming movie night." : "Unable to invite guests to this event. Please try again.", true);
  deliverEvent(event,"movie_night");
  finish("Invitations created! Email delivery follows each guest’s preferences.");
}
export async function respondToMovieNight(form: FormData) {
  const { supabase, user } = await requireUser();
  const event = String(form.get("eventId") ?? "");
  const response = String(form.get("response") ?? "");
  if (!uuid.test(event) || !["going","maybe","declined"].includes(response)) finish("Invalid RSVP.", true);
  const { data: active } = await supabase.from("movie_nights").select("id").eq("id",event).eq("cancelled",false).gt("starts_at",new Date().toISOString()).maybeSingle();
  if (!active) finish("This event is no longer accepting RSVPs.", true);
  const { data, error } = await supabase.from("movie_night_invitations").update({response}).eq("event_id",event).eq("invitee_id",user.id).select("event_id").maybeSingle();
  if (error || !data) finish("Unable to save your RSVP.",true);
  deliverEvent(event,"event_rsvp");
  finish("Your RSVP has been saved.");
}
export async function cancelMovieNight(form: FormData) {
  const { supabase, user } = await requireUser();
  const event = String(form.get("eventId") ?? "");
  if (!uuid.test(event)) finish("Invalid event.",true);
  const { data, error } = await supabase.from("movie_nights").update({cancelled:true}).eq("id",event).eq("host_id",user.id).select("id,family_group_id").maybeSingle();
  if (error || !data) finish("Unable to cancel this event.",true);
  if(data.family_group_id)deliverGroupEvent(user.id);
  deliverEvent(event,"event_cancelled");
 if(externalEmailConfigured())deliverExternal(event);
  finish("Movie night cancelled.");
}

export async function resendMovieNight(form:FormData){
 const {supabase}=await requireUser();
 const event=String(form.get("eventId")??"");
 const guest=String(form.get("guestId")??"");
 if(!uuid.test(event)||(guest&&!uuid.test(guest)))finish("Invalid invitation.",true);
 const {data,error}=await supabase.rpc("omh_resend_movie_night",{p_event:event,p_guest:guest||null});
 if(error)finish("Unable to resend invitations.",true);
 if(Number(data)>0)deliverEvent(event,"movie_night");
 finish(Number(data)>0?Number(data)+" pending invitation reminder(s) created.":"No eligible pending invitations. Reminders can be sent once every 24 hours.");
}

export async function inviteExternalGuests(form:FormData){
 const {supabase}=await requireUser();
 const event=String(form.get("eventId")??"");
 const emails=[...new Set(String(form.get("emails")??"").split(/[\s,;]+/).map(s=>s.trim().toLowerCase()).filter(Boolean))];
 const message=String(form.get("message")??"").trim();
 if(!uuid.test(event)||emails.length<1||emails.length>10||emails.some(email=>email.length>254||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))||message.length>500)finish("Enter between one and ten valid email addresses and a message of up to 500 characters.",true);
 const {data,error}=await supabase.rpc("omh_invite_external_guests",{p_event:event,p_emails:emails,p_message:message});
 if(error){
 const reason=error.message??"";
 finish(reason.includes("limit reached")?"Invitation limit reached. Please try again later.":reason.includes("Verified email required")?"Please verify your account email first.":"Unable to create external invitations. Only the owner or an assigned co-host of an upcoming event can invite guests.",true);
 }
 if(Number(data)>0&&externalEmailConfigured())deliverExternal(event);
 finish(Number(data)>0?Number(data)+(externalEmailConfigured()?" external invitation(s) queued for email delivery.":" external invitation(s) queued. Email delivery is not yet active."):"No new invitations were created. Duplicate or unavailable addresses are skipped.");
}

export async function editMovieNight(form:FormData){
 const {supabase}=await requireUser();
 const event=String(form.get("eventId")??""),movie=String(form.get("movieId")??""),title=String(form.get("title")??"").trim(),starts=String(form.get("startsAt")??""),location=String(form.get("location")??"").trim(),notes=String(form.get("notes")??"").trim();
 if(!uuid.test(event)||!uuid.test(movie)||!title||title.length>120||!Number.isFinite(Date.parse(starts))||Date.parse(starts)<=Date.now()||location.length>500||notes.length>1000)finish("Please check the movie, title, future date and field lengths.",true);
 const {error}=await supabase.rpc("omh_edit_movie_night",{p_event:event,p_movie:movie,p_title:title,p_starts:starts,p_location:location,p_notes:notes});
 if(error)finish("Unable to update this movie night. Only the owner and assigned co-hosts can edit upcoming events.",true);
 const {data:groupEvent}=await supabase.from("movie_nights").select("host_id,family_group_id").eq("id",event).maybeSingle();
 if(groupEvent?.family_group_id)deliverGroupEvent(groupEvent.host_id);
 deliverEvent(event,"event_changed");
 if(externalEmailConfigured())deliverExternal(event);
 finish("Movie night updated. Existing invitations and RSVPs are preserved.");
}
export async function setMovieNightCohost(form:FormData){
 const {supabase}=await requireUser();
 const event=String(form.get("eventId")??""),member=String(form.get("memberId")??""),operation=String(form.get("operation")??"");
 if(!uuid.test(event)||!uuid.test(member)||!["add","remove"].includes(operation))finish("Invalid co-host selection.",true);
 const {error}=await supabase.rpc("omh_set_movie_night_cohost",{p_event:event,p_user:member,p_enable:operation==="add"});
 if(error)finish("Unable to change co-host access. Only the event owner can appoint invited members, up to ten co-hosts.",true);
 finish(operation==="add"?"Co-host assigned.":"Co-host access removed.");
}

export async function retryMovieNightEmail(form:FormData){
 const {supabase}=await requireUser();
 const event=String(form.get("eventId")??""),guest=String(form.get("guestId")??"");
 if(!uuid.test(event)||!uuid.test(guest))finish("Invalid invitation.",true);
 const {data,error}=await supabase.rpc("omh_retry_movie_night_email",{p_event:event,p_guest:guest});
 if(error)finish("Unable to retry this invitation email.",true);
 if(Number(data)>0){deliverEvent(event,"movie_night");finish("Email retry requested. Check the delivery status shortly.");}
 finish("No eligible failed delivery to retry. The email may already be queued or the recipient may have opted out.");
}

export async function resendExternalMovieNight(form:FormData){
 const {supabase}=await requireUser();
 const event=String(form.get("eventId")??""),guest=String(form.get("guestId")??"");
 if(!uuid.test(event)||(guest&&!uuid.test(guest)))finish("Invalid invitation.",true);
 const {data,error}=await supabase.rpc("omh_resend_external_movie_night",{p_event:event,p_guest:guest||null});
 if(error)finish("Unable to resend external invitations.",true);
 if(Number(data)>0&&externalEmailConfigured())deliverExternal(event);
 finish(Number(data)>0?Number(data)+" external invitation(s) queued for processing.":"No eligible invitations. Existing queued emails, opt-outs and 24-hour cooldowns are respected.");
}

function discussionResult(event:string,error:boolean):never{revalidatePath("/events");redirect("/events?"+new URLSearchParams(error?{error:"Unable to complete the comment request.",event}:{message:"Discussion updated.",event})+"#discussion-"+event);}
export async function postEventComment(form:FormData){
 const {supabase}=await requireUser();const event=String(form.get("eventId")??""),body=String(form.get("body")??"").trim();
 if(!uuid.test(event)||!body||body.length>2000)finish("Enter a comment of up to 2,000 characters.",true);
 const {error}=await supabase.rpc("omh_post_member_event_comment",{p_event:event,p_body:body});
 discussionResult(event,Boolean(error));
}
export async function removeEventComment(form:FormData){
 const {supabase}=await requireUser();const event=String(form.get("eventId")??""),comment=String(form.get("commentId")??"");
 if(!uuid.test(event)||!uuid.test(comment)||form.get("confirm")!=="yes")finish("Invalid comment removal.",true);
 const {data,error}=await supabase.rpc("omh_remove_member_event_comment",{p_event:event,p_comment:comment});
 discussionResult(event,Boolean(error)||data!==true);
}

export async function saveMovieNightQuestions(form:FormData){
 const {supabase}=await requireUser();
 const event=String(form.get("eventId")??""),movie=String(form.get("movieId")??""),reset=form.get("operation")==="reset";
 if(!uuid.test(event)||!uuid.test(movie))finish("Invalid movie night.",true);
 const parse=(key:string)=>String(form.get(key)??"").split(/\r?\n/).map(q=>q.trim()).filter(Boolean);
 const before=reset?[]:parse("before"),after=reset?[]:parse("after");
 if(before.length>10||after.length>10||[...before,...after].some(q=>q.length>400))finish("Use up to ten questions per section, each at most 400 characters.",true);
 const {data,error}=await supabase.rpc("omh_save_movie_night_questions",{p_event:event,p_movie:movie,p_before:before,p_after:after,p_reset:reset});
 revalidatePath("/events");
 redirect("/events?"+new URLSearchParams(error||data!==true?{error:"Unable to save questions. Only hosts and co-hosts can edit the current film's guide.",event}:{message:reset?"Default discussion questions restored.":"Discussion questions saved.",event})+"#beyond-"+event);
}

export async function saveMovieNightBiblical(form:FormData){
 const {supabase}=await requireUser();
 const event=String(form.get("eventId")??""),movie=String(form.get("movieId")??""),reset=form.get("operation")==="reset",enabled=form.get("enabled")==="yes";
 if(!uuid.test(event)||!uuid.test(movie))finish("Invalid movie night.",true);
 const parse=(key:string)=>reset?[]:String(form.get(key)??"").split(/\r?\n/).map(q=>q.trim()).filter(Boolean);
 const scripture=parse("scripture"),before=parse("before"),after=parse("after");
 if([scripture,before,after].some(list=>list.length>10||list.some(q=>q.length>400)))finish("Use up to ten entries per section, each at most 400 characters.",true);
 const {data,error}=await supabase.rpc("omh_save_movie_night_biblical",{p_event:event,p_movie:movie,p_enabled:enabled,p_scripture:scripture,p_before:before,p_after:after,p_reset:reset});
 revalidatePath("/events");redirect("/events?"+new URLSearchParams(error||data!==true?{error:"Unable to save Biblical Perspective. Only hosts and co-hosts can edit the current film's guide.",event}:{message:enabled?"Biblical Perspective enabled.":"Biblical Perspective hidden from guests.",event})+"#beyond-"+event);
}
