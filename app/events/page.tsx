import Link from "next/link";
import SocialNav from "../components/social-nav";
import {featureVisible} from "../lib/feature-preferences";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";
import { createMovieNight, inviteToMovieNight, respondToMovieNight, cancelMovieNight, resendMovieNight, inviteExternalGuests } from "./actions";
import { EventTime, EventTimeInput } from "./EventTime";
import CalendarOptions from "./CalendarOptions";

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ movie?: string; friend?: string; event?: string; error?: string; message?: string }> }) {
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const hidden=await getHiddenFeatures(user);
  const movieId = typeof query.movie === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(query.movie) ? query.movie : null;
  const [events, invites, friendships, selected, ownGroups, externalGuests] = await Promise.all([
    supabase.from("movie_nights").select("id,host_id,movie_id,title,starts_at,location,notes,cancelled,movie:movies!movie_nights_movie_id_fkey(title,runtime_minutes,poster_url),host:profiles!movie_nights_host_id_fkey(display_name)").order("starts_at",{ascending:true}).limit(100),
    supabase.from("movie_night_invitations").select("event_id,invitee_id,response,last_invited_at"),
    supabase.from("friendships").select("user_low_id,user_high_id").or(`user_low_id.eq.${user.id},user_high_id.eq.${user.id}`),
    movieId ? supabase.from("movies").select("id,title").eq("id",movieId).maybeSingle() : Promise.resolve({data:null,error:null}),
    supabase.from("family_group_members").select("group_id").eq("user_id",user.id),
    supabase.from("omh_external_movie_night_guests").select("id,event_id,email,response,last_invited_at,revoked_at").eq("host_id",user.id).limit(1000),
  ]);
  const friendIds = (friendships.data ?? []).map(f => f.user_low_id === user.id ? f.user_high_id : f.user_low_id);
  const groupIds=(ownGroups.data??[]).map(g=>g.group_id);
  const groupMembers=groupIds.length?await supabase.from("family_group_members").select("user_id").in("group_id",groupIds).neq("user_id",user.id):{data:[],error:null};
  const familyIds=new Set((groupMembers.data??[]).map(m=>m.user_id));
  const ids=[...new Set([...friendIds,...familyIds])].filter(id=>id!==user.id);
  const selectedFriend = typeof query.friend === "string" && ids.includes(query.friend) ? query.friend : "";
  const selectedEvent = typeof query.event === "string" ? query.event : "";
  const names = [...new Set([...ids,...(invites.data ?? []).map(i=>i.invitee_id)])];
  const profiles = names.length ? await supabase.from("profiles").select("id,display_name").in("id",names) : {data:[],error:null};
  const nameById = new Map((profiles.data ?? []).map(p=>[p.id,p.display_name]));
  const now = Date.now();
  const rows = events.data ?? [];
  const upcoming = rows.filter(e=>!e.cancelled && Date.parse(e.starts_at)>now);
  const past = rows.filter(e=>e.cancelled || Date.parse(e.starts_at)<=now);
  return <main className="account-page omh-community-page omh-events-page"><div className="account-shell">
    <Link href="/community" className="back-link">← Community</Link>
    <div className="eyebrow">Enjoy cinema together</div><h1 className="omh-page-title">Movie Nights &amp; Events</h1>
    <p className="account-intro">Host a movie night, invite friends and family group members, and see who is coming. Only hosts and invited members can see event details.</p>
    <SocialNav current="/events"/>
    {query.error && <p className="account-alert account-error" role="alert">{query.error}</p>}
    {query.message && <p className="account-alert account-success" role="status">{query.message}</p>}
    <nav className="omh-mobile-community-jumps" aria-label="Page sections"><a href="#event-upcoming">Upcoming</a><a href="#event-plan">Plan a night</a><a href="#event-past">Past events</a></nav><section id="event-plan" className="account-card" style={{marginBottom:28}}>
      <h2>Plan a Movie Night</h2>
      {selected.error ? <p>Unable to load the movie.</p> : selected.data ? <form action={createMovieNight} className="account-form">
        <input type="hidden" name="movieId" value={selected.data.id}/>
        <p>Selected film: <strong><Link href={"/movies/"+selected.data.id}>{selected.data.title}</Link></strong> · <Link href="/movies">Choose a different film</Link></p>
        {selectedFriend&&<><input type="hidden" name="friend" value={selectedFriend}/><p>Planning with {nameById.get(selectedFriend)??"your friend"}. You can review and send their invitation after creating the event.</p></>}
        <label htmlFor="eventTitle">Event name</label><input id="eventTitle" name="title" defaultValue={selected.data.title.slice(0,108) + " Movie Night"} maxLength={120} required/>
        <EventTimeInput/>
        <label htmlFor="eventLocation">Location or viewing link (optional)</label><input id="eventLocation" name="location" maxLength={500} placeholder="Address, theater, or online viewing link"/>
        <label htmlFor="eventNotes">Message to guests (optional)</label><textarea id="eventNotes" name="notes" rows={3} maxLength={1000}/>
        <button type="submit" className="button-primary account-submit">Create Movie Night</button>
      </form> : <><p>Choose a movie from the catalog to plan your next gathering.</p><Link href="/movies" className="button-primary">Choose a Movie</Link></>}
    </section>
    {events.error || invites.error ? <p role="alert">Unable to load events. Please refresh.</p> : <>
      {[{id:"event-upcoming",title:"Upcoming Movie Nights",items:upcoming},{id:"event-past",title:"Past or Cancelled Events",items:past}].map(section=><section id={section.id} key={section.title} style={{marginBottom:32}}>
        <h2 style={{marginBottom:16}}>{section.title}</h2>
        {!section.items.length && <p className="detail-muted">No events here yet.</p>}
        {section.items.map(event=>{
          const hosted = event.host_id===user.id;
          const active = !event.cancelled && Date.parse(event.starts_at)>now;
          const eventInvites = (invites.data ?? []).filter(i=>i.event_id===event.id);
          const external = (externalGuests.data??[]).filter(g=>g.event_id===event.id);
          const mine = eventInvites.find(i=>i.invitee_id===user.id);
          const available = ids.filter(id=>!eventInvites.some(i=>i.invitee_id===id));
          const movie = Array.isArray(event.movie)?event.movie[0]:event.movie;
          const host = Array.isArray(event.host)?event.host[0]:event.host;
          return <article id={"event-"+event.id} key={event.id} className="account-card omh-event-card" style={{marginBottom:16}}>
            <div className="eyebrow">{event.cancelled?"Cancelled":hosted?"You're hosting":"You're invited"}</div>
            <div style={{display:"flex",gap:16,alignItems:"center",margin:"12px 0"}}>{movie?.poster_url&&<Link href={"/movies/"+event.movie_id} style={{flexShrink:0}}><img src={movie.poster_url} alt={(movie.title??"Movie")+" poster"} loading="lazy" style={{width:"clamp(72px,18vw,112px)",aspectRatio:"2/3",objectFit:"cover",borderRadius:6,border:"1px solid var(--border)"}}/></Link>}<div style={{minWidth:0}}><h3 style={{fontSize:24}}>{event.title}</h3><p><Link href={"/movies/"+event.movie_id} style={{color:"var(--burgundy)",textDecoration:"underline"}}>{movie?.title??"Movie"}</Link></p><p><EventTime value={event.starts_at}/></p><p>Hosted by {hosted?"you":host?.display_name??"Member"}</p></div></div>
            <details className="omh-film-next-details"><summary>Movie tools</summary><div className="omh-link-grid"><Link href={"/movies/"+event.movie_id+"#personal-rating"}>Rate this movie →</Link><Link href={"/my-movie-house/collection?mode=check&film="+event.movie_id+"#ownership-results"}>Check ownership →</Link>{featureVisible("/my-movie-house/library",hidden)&&!active&&!event.cancelled&&<Link href={"/my-movie-house/library?movie="+event.movie_id+"#diary"}>Log a viewing →</Link>}</div></details>
            {active&&<CalendarOptions id={event.id} title={event.title} startsAt={event.starts_at} runtime={movie?.runtime_minutes??null}/>}
            {event.location && <p style={{overflowWrap:"anywhere"}}><strong>Location / viewing link:</strong> {event.location}</p>}
            {event.notes && <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{event.notes}</p>}
            {hosted ? <>
              <h4 style={{marginTop:16}}>Guest responses</h4>
              {!eventInvites.length&&!external.length && <p>No invitations yet.</p>}
              {eventInvites.map(i=><div key={i.invitee_id} style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:10,marginBottom:8}}><span>{nameById.get(i.invitee_id)??"Member"} — {i.response}</span>{i.response==="pending"&&<small>Last invitation: <EventTime value={i.last_invited_at}/></small>}{active&&i.response==="pending"&&<form action={resendMovieNight}><input type="hidden" name="eventId" value={event.id}/><input type="hidden" name="guestId" value={i.invitee_id}/><button type="submit" className="button-secondary" disabled={Date.parse(i.last_invited_at)>now-86400000}>Resend Invite</button></form>}</div>)}
              {active&&eventInvites.some(i=>i.response==="pending")&&<form action={resendMovieNight} style={{marginTop:12}}><input type="hidden" name="eventId" value={event.id}/><button type="submit" className="button-secondary" disabled={!eventInvites.some(i=>i.response==="pending"&&Date.parse(i.last_invited_at)<=now-86400000)}>Resend All Pending Invitations</button><p className="detail-muted">Reminders are limited to once every 24 hours per guest.</p></form>}
              <h4 style={{marginTop:16}}>Guests invited by email</h4>
              {externalGuests.error?<p role="alert">Unable to load external guests.</p>:external.length?external.map(g=><div key={g.id} style={{padding:"8px 0",overflowWrap:"anywhere"}}><strong>{g.email}</strong> — {g.revoked_at?"Revoked":g.response}<div className="detail-muted">{g.last_invited_at?<><span>Last email: </span><EventTime value={g.last_invited_at}/></>: "Email not yet delivered"}</div></div>):<p className="detail-muted">No external guests yet.</p>}
              {active && <>
                {friendships.error || ownGroups.error || groupMembers.error || profiles.error ? <p>Unable to load eligible guests. Please refresh.</p> : available.length ? <form action={inviteToMovieNight} style={{marginTop:16}}>
                  <input type="hidden" name="eventId" value={event.id}/>
                  <fieldset className="omh-event-invite-options" style={{border:"1px solid var(--border)",padding:12,marginBottom:12}}><legend>Invite friends and family group members</legend>
                  {available.map(id=><label key={id} style={{display:"flex",alignItems:"center",gap:8,padding:5}}><input type="checkbox" name="friendId" value={id} defaultChecked={event.id===selectedEvent&&id===selectedFriend}/>{nameById.get(id)??"Member"}{familyIds.has(id)?" (Family group)":""}</label>)}
                  </fieldset><button type="submit" className="button-primary">Send Invitations</button>
                </form> : <p style={{marginTop:12}}>No additional friends or family group members to invite. <Link href="/friends">Manage friends</Link>.</p>}
                <details className="omh-film-next-details" style={{marginTop:16}}><summary>Invite by Email</summary><form action={inviteExternalGuests} className="account-form" style={{marginTop:12}}><input type="hidden" name="eventId" value={event.id}/><p>Invite guests who are not yet members. Enter up to 10 addresses, separated by commas or new lines.</p><label htmlFor={"guest-emails-"+event.id}>Guest email addresses</label><textarea id={"guest-emails-"+event.id} name="emails" rows={3} maxLength={2600} required placeholder="guest@example.com"/><label htmlFor={"guest-message-"+event.id}>Personal message (optional)</label><textarea id={"guest-message-"+event.id} name="message" rows={3} maxLength={500}/><p className="detail-muted">External email delivery is being prepared. Invitations created here are queued, not yet sent.</p><button type="submit" className="button-primary">Queue Email Invitations</button></form></details>
                <form action={cancelMovieNight} style={{marginTop:16}}><input type="hidden" name="eventId" value={event.id}/><button type="submit" className="button-secondary">Cancel Event</button></form>
              </>}
            </> : mine && <><p><strong>Your RSVP:</strong> {mine.response}</p>{active && <form className="omh-event-rsvp" action={respondToMovieNight} style={{display:"flex",flexWrap:"wrap",gap:8,marginTop:12}}>
              <input type="hidden" name="eventId" value={event.id}/>
              {[["going","Going"],["maybe","Maybe"],["declined","Can't Go"]].map(([value,label])=><button key={value} name="response" value={value} type="submit" className={mine.response===value?"button-primary":"button-secondary"}>{label}</button>)}
            </form>}</>}
          </article>;
        })}
      </section>)}
      <p className="detail-muted">Showing up to 100 events. Times are displayed in your device's local timezone.</p>
    </>}
  </div></main>;
}
