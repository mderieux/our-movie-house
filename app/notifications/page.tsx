import Link from "next/link";
import PendingInvitations from "../families/PendingInvitations";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";
import { markNotificationsRead,saveMonthlyEmailPreference } from "./actions";
import { EventTime } from "../events/EventTime";

const descriptions: Record<string,{title:string;body:string;href:string;icon:string}> = {
 monthly_nominations:{title:"Movie of the Month: nominations open",body:"Nominate a film for the monthly ballot.",href:"/movie-of-the-month",icon:"🎬"},
 monthly_voting:{title:"Movie of the Month: voting open",body:"Cast your vote for the monthly winner.",href:"/movie-of-the-month",icon:"🗳️"},
 monthly_closed:{title:"Movie of the Month: voting ended",body:"See the final results.",href:"/movie-of-the-month",icon:"🏆"},
 friend_request:{title:"New friend request",body:"A member wants to connect with you.",href:"/friends",icon:"👤"},
 friend_accepted:{title:"Friend request accepted",body:"You have a new movie-loving friend.",href:"/friends",icon:"🤝"},
 recommendation:{title:"New movie recommendation",body:"A friend shared a movie with you.",href:"/recommendations",icon:"🎬"},
 movie_night:{title:"Movie night invitation",body:"A friend invited you to an event. View details and RSVP.",href:"/events",icon:"📅"},
 event_cancelled:{title:"Movie night cancelled",body:"The host cancelled an event you were invited to.",href:"/events",icon:"📅"},
 event_rsvp:{title:"Movie night RSVP",body:"A guest updated their response to your event.",href:"/events",icon:"📅"},
 family_invitation:{title:"Family group invitation",body:"You were invited to a family group. Review any pending invitation above or in My Family Groups.",href:"/families",icon:"👪"},
};
export default async function NotificationsPage({searchParams}:{searchParams:Promise<{error?:string;message?:string}>}) {
 const params = await searchParams;
 const supabase = await createClient();
 const {data:{user}} = await supabase.auth.getUser();
 if(!user) redirect("/login");
 const {data,error} = await supabase.from("member_notifications").select("id,kind,source_key,created_at,read_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(100);
 const rows = data ?? [];
 const pref=await supabase.from("member_email_preferences").select("monthly_ballot_email").eq("user_id",user.id).maybeSingle();
 return <main className="account-page"><div className="account-shell account-shell-narrow">
   <Link href="/profile" className="back-link">← Back to My Profile</Link>
   <div className="eyebrow">Stay connected</div><h1>Notifications</h1>
   <p className="account-intro">Your private updates from friends, family groups, movie nights and community activities.</p>
   {params.message&&<p role="status" className="account-alert account-success">{params.message}</p>}
   <section className="account-card"><h2>Movie of the Month email alerts</h2>{pref.error?<p role="alert">Email preferences are unavailable.</p>:<form action={saveMonthlyEmailPreference} className="account-form"><label><input type="checkbox" name="monthly_ballot_email" defaultChecked={Boolean(pref.data?.monthly_ballot_email)}/> Email me when nominations open, voting opens and voting ends.</label><button type="submit" className="button-secondary">Save email preference</button></form>}<p>Website alerts are always enabled for these phases.</p></section>
   <PendingInvitations from="notifications"/>
   {params.error && <p role="alert" className="account-alert account-error">{params.error}</p>}
   {error ? <p role="alert">Unable to load notifications. Please refresh.</p> : <>
     <form action={markNotificationsRead} style={{marginBottom:20}}><input type="hidden" name="id" value="all"/><button type="submit" className="button-secondary">Mark All as Read</button></form>
     {!rows.length && <section className="account-card"><h2>You're all caught up</h2><p>New activity will appear here.</p></section>}
     {rows.map(row=>{
       const item=descriptions[row.kind] ?? {title:"New activity",body:"Check your profile for updates.",href:"/profile",icon:"🔔"};
       return <article key={row.id} className="account-card" style={{marginBottom:12,borderLeft:row.read_at?"1px solid var(--border)":"4px solid var(--burgundy)"}}>
         <div style={{display:"flex",alignItems:"flex-start",gap:12}}><span aria-hidden="true" style={{fontSize:22}}>{item.icon}</span><div style={{flex:1,minWidth:0}}>
           <h2 style={{fontSize:21}}>{item.title} {!row.read_at && <small style={{color:"var(--burgundy)",fontSize:12}}>• New</small>}</h2>
           <p>{item.body}</p><p className="detail-muted" style={{fontSize:12,marginTop:6}}><EventTime value={row.created_at}/></p>
           <div style={{display:"flex",flexWrap:"wrap",gap:12,marginTop:14,alignItems:"center"}}>
             <Link href={row.kind.startsWith("monthly_")&&/^[0-9a-f-]{36}$/i.test(row.source_key)?item.href+"?ballot="+row.source_key:item.href} className="button-primary">View Details</Link>
             {!row.read_at && <form action={markNotificationsRead}><input type="hidden" name="id" value={row.id}/><button className="button-secondary" type="submit">Mark as Read</button></form>}
           </div>
         </div></div>
       </article>;
     })}
     <p className="detail-muted">Showing the latest 100 notifications.</p>
   </>}
 </div></main>;
}
