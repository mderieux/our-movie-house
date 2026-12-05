import Link from "next/link";
import PendingInvitations from "../families/PendingInvitations";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";
import { markNotificationsRead,saveMonthlyEmailPreference,openNotification,setNotificationArchived } from "./actions";
import { EventTime } from "../events/EventTime";

const descriptions: Record<string,{title:string;body:string;href:string;icon:string}> = {
 family_nomination:{title:"New family movie nomination",body:"A family member nominated a movie. View the nomination and vote if you wish.",href:"/families",icon:"🎬"},
 classic_suggestion_added:{title:"Your classic suggestion was added",body:"A film you suggested is now in the movie catalog.",href:"/movies/suggest?mine=1",icon:"🎬"},
 monthly_nominations:{title:"Movie of the Month: nominations open",body:"Nominate a film for the monthly ballot.",href:"/movie-of-the-month",icon:"🎬"},
 monthly_voting:{title:"Movie of the Month: voting open",body:"Cast your vote for the monthly winner.",href:"/movie-of-the-month",icon:"🗳️"},
 monthly_closed:{title:"Movie of the Month: voting ended",body:"See the final results.",href:"/movie-of-the-month",icon:"🏆"},
 friend_request:{title:"New friend request",body:"A member wants to connect with you.",href:"/friends",icon:"👤"},
 friend_accepted:{title:"Friend request accepted",body:"You have a new movie-loving friend.",href:"/friends",icon:"🤝"},
 recommendation:{title:"New movie recommendation",body:"A friend shared a movie with you.",href:"/recommendations",icon:"🎬"},
 movie_night:{title:"Movie night invitation",body:"A friend invited you to an event. View details and RSVP.",href:"/events",icon:"📅"},
 event_reminder:{title:"Movie Night Coming Up",body:"Your movie night is coming up soon. Review the details and your RSVP.",href:"/events",icon:"📅"},
 event_changed:{title:"Movie Night Updated",body:"The movie night details have changed. Review the updated event and your RSVP.",href:"/events",icon:"📅"},
 event_cancelled:{title:"Movie night cancelled",body:"The host cancelled an event you were invited to.",href:"/events",icon:"📅"},
 event_rsvp:{title:"Movie night RSVP",body:"A guest updated their response to your event.",href:"/events",icon:"📅"},
 family_invitation:{title:"Family group invitation",body:"You were invited to a family group. Review any pending invitation above or in My Family Groups.",href:"/families",icon:"👪"},
};
export default async function NotificationsPage({searchParams}:{searchParams:Promise<{error?:string;message?:string;filter?:string;page?:string}>}) {
 const params = await searchParams;
 const supabase = await createClient();
 const {data:{user}} = await supabase.auth.getUser();
 if(!user) redirect("/login?next=%2Fnotifications");
 const filter=params.filter==="archived"?"archived":params.filter==="unread"?"unread":"all",page=Math.max(1,Math.min(10000,Math.floor(Number(params.page)||1))),size=25;
 let query=supabase.from("member_notifications").select("id,kind,source_key,created_at,read_at,archived_at",{count:"exact"}).eq("user_id",user.id).order("created_at",{ascending:false}).order("id",{ascending:false});
 query=filter==="archived"?query.not("archived_at","is",null):query.is("archived_at",null);
 if(filter==="unread")query=query.is("read_at",null);
 const [{data,error,count},pref,unread]=await Promise.all([query.range((page-1)*size,page*size-1),supabase.from("member_email_preferences").select("monthly_ballot_email").eq("user_id",user.id).maybeSingle(),supabase.from("member_notifications").select("id",{count:"exact",head:true}).eq("user_id",user.id).is("read_at",null).is("archived_at",null)]);
 const rows=data??[];const href=(n:number)=>"/notifications?"+new URLSearchParams({filter,page:String(n)});
 return <main className="account-page omh-notifications-page"><div className="account-shell account-shell-narrow">
   <Link href="/profile" className="back-link">← Back to My Profile</Link>
   <div className="eyebrow">Stay connected</div><h1>Notifications</h1>
   <p className="account-intro">Your private updates from friends, family groups, movie nights and community activities. Archive an update to tidy your inbox without deleting the original invitation or request.</p>
   {params.message&&<p role="status" className="account-alert account-success">{params.message}</p>}
   <nav className="omh-mobile-community-jumps" aria-label="Page sections"><a href="#notification-inbox">Inbox</a><a href="#notification-email">Email settings</a></nav><details id="notification-email" className="account-card"><summary>Movie of the Month email preferences</summary>{pref.error?<p role="alert">Email preferences are unavailable.</p>:<form action={saveMonthlyEmailPreference} className="account-form"><label><input type="checkbox" name="monthly_ballot_email" defaultChecked={Boolean(pref.data?.monthly_ballot_email)}/> Email me when nominations open, voting opens and voting ends.</label><button type="submit" className="button-secondary">Save email preference</button></form>}<p>Website alerts are always enabled for these phases.</p></details>
   <section className="account-card" style={{marginTop:12,marginBottom:16}}><h2>Email notification preferences</h2><p>Choose which invitations and activity emails you receive.</p><Link href="/notifications/email" className="button-secondary">Manage email preferences</Link></section>
   <PendingInvitations from="notifications"/>
   {params.error && <p role="alert" className="account-alert account-error">{params.error}</p>}
   {error ? <p role="alert">Unable to load notifications. Please refresh.</p> : <>
     <nav id="notification-inbox" className="omh-library-tabs" aria-label="Notification filters"><Link href="/notifications" aria-current={filter==="all"?"page":undefined}>Inbox</Link><Link href="/notifications?filter=unread" aria-current={filter==="unread"?"page":undefined}>Unread ({unread.error?"—":unread.count??0})</Link><Link href="/notifications?filter=archived" aria-current={filter==="archived"?"page":undefined}>Archived</Link></nav>
     {filter!=="archived"&&<form action={markNotificationsRead} style={{marginBottom:20}}><input type="hidden" name="id" value="all"/><input type="hidden" name="filter" value={filter}/><button type="submit" className="button-secondary">Mark All as Read</button></form>}
     {!rows.length && <section className="account-card"><h2>{filter==="archived"?"No archived notifications":"You’re all caught up"}</h2><p>{filter==="archived"?"Archived updates appear here. Restore them whenever you want.":filter==="unread"?"No unread notifications on this page.":"New activity will appear here."}</p></section>}
     {rows.map(row=>{
       const item=descriptions[row.kind] ?? {title:"New activity",body:"Check your profile for updates.",href:"/profile",icon:"🔔"};
       return <article key={row.id} className="account-card omh-notification-card" style={{marginBottom:12,borderLeft:row.read_at?"1px solid var(--border)":"4px solid var(--burgundy)"}}>
         <div style={{display:"flex",alignItems:"flex-start",gap:12}}><span aria-hidden="true" style={{fontSize:22}}>{item.icon}</span><div style={{flex:1,minWidth:0}}>
           <h2 style={{fontSize:21}}>{item.title} {!row.read_at && !row.archived_at && <small style={{color:"var(--burgundy)",fontSize:12}}>• New</small>}</h2>
           <p>{item.body}</p><p className="detail-muted" style={{fontSize:12,marginTop:6}}><EventTime value={row.created_at}/></p>
           <div className="omh-notification-actions" style={{display:"flex",flexWrap:"wrap",gap:12,marginTop:14,alignItems:"center"}}>
             <form action={openNotification}><input type="hidden" name="id" value={row.id}/><button type="submit" className="button-primary">View Details</button></form>
             {!row.read_at && !row.archived_at && <form action={markNotificationsRead}><input type="hidden" name="id" value={row.id}/><input type="hidden" name="filter" value={filter}/><button className="button-secondary" type="submit">Mark as Read</button></form>}
             <form action={setNotificationArchived}><input type="hidden" name="id" value={row.id}/><input type="hidden" name="operation" value={row.archived_at?"restore":"archive"}/><input type="hidden" name="filter" value={filter}/><button className="button-secondary" type="submit">{row.archived_at?"Restore to Inbox":"Archive"}</button></form>
           </div>
         </div></div>
       </article>;
     })}
     <nav className="omh-admin-actions" aria-label="Notification pages">{page>1&&<Link href={href(page-1)}>Previous</Link>}<span>Page {page}</span>{(count??0)>page*size&&<Link href={href(page+1)}>Next</Link>}</nav>
   </>}
 </div></main>;
}
