"use server";
import { createClient } from "../lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
export async function markNotificationsRead(form: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const id = String(form.get("id") ?? "");
  if (id !== "all" && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) redirect("/notifications?error=Invalid%20notification");
  let update = supabase.from("member_notifications").update({read_at:new Date().toISOString()}).eq("user_id",user.id).is("read_at",null);
  if (id !== "all") update = update.eq("id",id);
  else update=update.is("archived_at",null);
  const { error } = await update;
  if (error) redirect("/notifications?error=Unable%20to%20mark%20notifications%20read");
  revalidatePath("/", "layout");
  redirect(form.get("filter")==="unread"?"/notifications?filter=unread":"/notifications");
}

export async function saveMonthlyEmailPreference(formData:FormData){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {error}=await supabase.from("member_email_preferences").upsert({user_id:user.id,monthly_ballot_email:formData.get("monthly_ballot_email")==="on",updated_at:new Date().toISOString()},{onConflict:"user_id"});
 revalidatePath("/notifications");redirect("/notifications?"+(error?"error=Unable%20to%20save%20email%20preferences":"message=Email%20preferences%20saved"));
}

export async function openNotification(form:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fnotifications");
 const id=String(form.get("id")??"");const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 if(!uuid.test(id))redirect("/notifications?error=Invalid%20notification");
 const {data:row,error}=await s.from("member_notifications").select("id,kind,source_key,read_at").eq("user_id",user.id).eq("id",id).maybeSingle();
 if(error||!row)redirect("/notifications?error=Notification%20unavailable");
 const destinations:Record<string,string>={classic_suggestion_added:"/movies/suggest?mine=1",monthly_nominations:"/movie-of-the-month",monthly_voting:"/movie-of-the-month",monthly_closed:"/movie-of-the-month",friend_request:"/friends",friend_accepted:"/friends",recommendation:"/recommendations",movie_night:"/events",event_cancelled:"/events",event_changed:"/events",event_reminder:"/events",event_rsvp:"/events",family_invitation:"/families"};
 let target=destinations[row.kind]??"/profile";
 if(row.kind==="family_nomination"&&uuid.test(row.source_key)){const nomination=await s.from("omh_family_nominations").select("group_id").eq("id",row.source_key).maybeSingle();target=nomination.data?"/families/"+nomination.data.group_id+"?familyNight=1&nomination="+row.source_key+"#nomination-"+row.source_key:"/families";}
 if(target==="/movie-of-the-month"&&typeof row.source_key==="string"&&uuid.test(row.source_key))target+="?ballot="+row.source_key;
 if(target==="/events"&&typeof row.source_key==="string"){const eventId=row.source_key.split(":")[0];if(uuid.test(eventId))target+="#event-"+eventId;}
 if(!row.read_at){const update=await s.from("member_notifications").update({read_at:new Date().toISOString()}).eq("user_id",user.id).eq("id",id).is("read_at",null);if(update.error)redirect("/notifications?error=Unable%20to%20open%20notification");}
 revalidatePath("/","layout");redirect(target);
}

export async function setNotificationArchived(form:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fnotifications");
 const id=String(form.get("id")??""),operation=form.get("operation"),filter=form.get("filter");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||!(operation==="archive"||operation==="restore"))redirect("/notifications?error=Invalid%20notification");
 const archive=operation==="archive";
 const {data,error}=await s.from("member_notifications").update({archived_at:archive?new Date().toISOString():null}).eq("user_id",user.id).eq("id",id).select("id").maybeSingle();
 const query=new URLSearchParams({filter:filter==="archived"?"archived":filter==="unread"?"unread":"all"});
 if(error||!data)query.set("error","Unable to update notification.");else query.set("message",archive?"Notification archived.":"Notification restored to inbox.");
 revalidatePath("/","layout");redirect("/notifications?"+query.toString()+"#notification-inbox");
}
