import Link from "next/link";
import SocialNav from "../components/social-nav";
import {featureVisible} from "../lib/feature-preferences";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";
import { createMovieNight, inviteToMovieNight, respondToMovieNight, cancelMovieNight, resendMovieNight, inviteExternalGuests, editMovieNight, setMovieNightCohost, retryMovieNightEmail, resendExternalMovieNight } from "./actions";
import { EventTime, EventTimeInput, EditEventTimeInput } from "./EventTime";
import CalendarOptions from "./CalendarOptions";
import LinkCalendarSubscription from "./LinkCalendarSubscription";
import BeyondTheScreen from "./BeyondTheScreen";
import HollywoodExperience,{MovieNightPrintables} from "./HollywoodExperience";
import PlanNextMovieNight from "./PlanNextMovieNight";
import {saveMovieNightQuestions} from "./actions";
import GuestRoster,{type GuestRow} from "./GuestRoster";
import EventDiscussion,{type EventComment} from "./EventDiscussion";
import {postEventComment,removeEventComment} from "./actions";
import {externalEmailConfigured} from "../lib/external-email";

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ movie?: string; friend?: string; event?: string; group?: string; suggestedDate?: string; error?: string; message?: string }> }) {
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const hidden=await getHiddenFeatures(user);
  const subscription=await supabase.rpc("omh_calendar_subscription_status");
  const movieId = typeof query.movie === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(query.movie) ? query.movie : null;
  const [events, invites, friendships, selected, ownGroups, externalGuests, cohosts, catalog] = await Promise.all([
    supabase.from("movie_nights").select("id,host_id,movie_id,title,starts_at,location,notes,cancelled,family_group_id,discussion_questions,biblical_perspective,movie:movies!movie_nights_movie_id_fkey(title,release_year,runtime_minutes,poster_url,genre_1,genre_2,major_themes,central_message,mpaa_rating,production_studio),host:profiles!movie_nights_host_id_fkey(display_name)").order("starts_at",{ascending:true}).limit(100),
    supabase.from("movie_night_invitations").select("event_id,invitee_id,response,last_invited_at"),
    supabase.from("friendships").select("user_low_id,user_high_id").or(`user_low_id.eq.${user.id},user_high_id.eq.${user.id}`),
    movieId ? supabase.from("movies").select("id,title").eq("id",movieId).maybeSingle() : Promise.resolve({data:null,error:null}),
    supabase.from("family_group_members").select("group_id").eq("user_id",user.id),
    supabase.from("omh_external_movie_night_guests").select("id,event_id,email,response,last_invited_at,revoked_at").limit(1000),
    supabase.from("omh_movie_night_cohosts").select("event_id,user_id").limit(1000),
    supabase.from("movies").select("id,title,release_year").order("title").limit(1000),
  ]);
  const friendIds = (friendships.data ?? []).map(f => f.user_low_id === user.id ? f.user_high_id : f.user_low_id);
  const groupIds=(ownGroups.data??[]).map(g=>g.group_id);
  const suggestedDate=typeof query.group==="string"&&groupIds.includes(query.group)&&typeof query.suggestedDate==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(query.suggestedDate)&&Number.isFinite(Date.parse(query.suggestedDate+"T00:00:00Z"))&&new Date(query.suggestedDate+"T00:00:00Z").toISOString().slice(0,10)===query.suggestedDate?query.suggestedDate:"";
  const groupOptions=groupIds.length?await supabase.from("family_groups").select("id,name").in("id",groupIds).order("name"):{data:[],error:null};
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
  const eventMovieIds=[...new Set(rows.map(e=>e.movie_id).filter(Boolean))];
  const filmExperiences=eventMovieIds.length?await supabase.from("omh_film_experiences").select("id,movie_id,category,title,description,source_label,source_url").in("movie_id",eventMovieIds).order("title").limit(1000):{data:[],error:null};
  const movieCredits=eventMovieIds.length?await supabase.from("movie_credits").select("movie_id,person_id,credit_type,billing_order,person:people(name,photo_url,commons_image_credit)").in("movie_id",eventMovieIds).order("billing_order",{ascending:true,nullsFirst:false}).limit(1000):{data:[],error:null};
  const actorCredits=(movieCredits.data??[]).filter(c=>/actor|actress|cast/i.test(c.credit_type??""));
  const actorIds=[...new Set(actorCredits.map(c=>c.person_id).filter(Boolean))];
  const starTreats=actorIds.length?await supabase.from("omh_star_treats").select("id,person_id,treat_name,association,historical_context,source_label,source_url,serving_suggestion").in("person_id",actorIds):{data:[],error:null};
  // Only request trivia for films whose scheduled screening has ended.
  const screeningEnded=(event:typeof rows[number])=>{
    const film=Array.isArray(event.movie)?event.movie[0]:event.movie;
    const runtime=film?.runtime_minutes;
    return !event.cancelled&&Date.parse(event.starts_at)+((typeof runtime==="number"&&runtime>0?runtime:120)*60000)<=now;
  };
  const triviaMovieIds=[...new Set(rows.filter(screeningEnded).map(e=>e.movie_id))];
  const trivia=triviaMovieIds.length?await supabase.from("omh_film_trivia").select("id,movie_id,category,prompt,answer,explanation,difficulty,source_url").in("movie_id",triviaMovieIds).order("id").limit(1000):{data:[],error:null};

  const roster=rows.length?await supabase.rpc("omh_member_movie_night_rosters",{p_events:rows.map(e=>e.id)}):{data:[],error:null};
  const rosterRows=(roster.data??[]) as GuestRow[];
  const threads=rows.length?await supabase.rpc("omh_member_event_threads",{p_events:rows.map(e=>e.id)}):{data:[],error:null};
  const discussionByEvent=new Map<string,EventComment[]>((threads.data??[]).map((r:{event_id:string;comments:EventComment[]})=>[r.event_id,r.comments]));
  const managedEvents=rows.filter(e=>e.host_id===user.id||(cohosts.data??[]).some(c=>c.event_id===e.id&&c.user_id===user.id));
  const statusByEvent=new Map<string,Map<string,{delivery_status:string;can_retry:boolean}>>();
  await Promise.all(managedEvents.map(async e=>{
    const {data,error}=await supabase.rpc("omh_movie_night_email_status",{p_event:e.id});
    if(!error)statusByEvent.set(e.id,new Map((data??[]).map((r:{guest_id:string;delivery_status:string;can_retry:boolean})=>[r.guest_id,r])));
  }));
  const deliveryLabels:Record<string,string>={sent:"Accepted by email provider",queued:"Email queued",processing:"Email processing",retry_pending:"Email retry pending",exhausted:"Email attempts exhausted",disabled:"Email notifications disabled",unavailable:"No email delivery record",skipped:"Email skipped"};
  const upcoming = rows.filter(e=>!e.cancelled && Date.parse(e.starts_at)>now).sort((a,b)=>a.id===selectedEvent?-1:b.id===selectedEvent?1:Date.parse(a.starts_at)-Date.parse(b.starts_at));
  const past = rows.filter(e=>e.cancelled || Date.parse(e.starts_at)<=now).sort((a,b)=>Date.parse(b.starts_at)-Date.parse(a.starts_at));
  return <main className="account-page omh-community-page omh-events-page"><div className="account-shell">
    <Link href="/community" className="back-link">← Community</Link>
    <div className="eyebrow">Enjoy cinema together</div><h1 className="omh-page-title">Movie Nights &amp; Events</h1>
    <p className="account-intro">Host a movie night, invite friends and family group members, and see who is coming. Only hosts and invited members can see event details.</p>
    <details className="omh-film-next-details"><summary>Community navigation</summary><SocialNav current="/events"/></details>
    {query.error && <p className="account-alert account-error" role="alert">{query.error}</p>}
    {query.message && <p className="account-alert account-success" role="status">{query.message}</p>}
    <nav className="omh-mobile-community-jumps" aria-label="Page sections"><a href="#event-upcoming">Upcoming</a><a href="#event-plan">Plan a night</a><a href="#event-past">Past events</a></nav>
    {events.error || invites.error ? <p role="alert">Unable to load events. Please refresh.</p> : <>
      {[{id:"event-upcoming",title:"Upcoming Movie Nights",items:upcoming},{id:"event-past",title:"Past or Cancelled Events",items:past}].map(section=><div key={section.id}>{section.id==="event-past"&&<><LinkCalendarSubscription initialActive={subscription.data===true}/><section id="event-plan" className="account-card" style={{marginBottom:28}}>
      <h2>Plan a Movie Night</h2>
      {selected.error ? <p>Unable to load the movie.</p> : selected.data ? <form action={createMovieNight} className="account-form">
        <input type="hidden" name="movieId" value={selected.data.id}/>
        <p>Selected film: <strong><Link href={"/movies/"+selected.data.id}>{selected.data.title}</Link></strong> · <Link href="/movies">Choose a different film</Link></p>
        {selectedFriend&&<><input type="hidden" name="friend" value={selectedFriend}/><p>Planning with {nameById.get(selectedFriend)??"your friend"}. You can review and send their invitation after creating the event.</p></>}
        <label htmlFor="eventTitle">Event name</label><input id="eventTitle" name="title" defaultValue={selected.data.title.slice(0,108) + " Movie Night"} maxLength={120} required/>
        <label htmlFor="eventFamilyGroup">Family group activity (optional)</label><select id="eventFamilyGroup" name="familyGroupId" defaultValue={typeof query.group==="string"&&groupIds.includes(query.group)?query.group:""}><option value="">Private event — no group activity emails</option>{(groupOptions.data??[]).map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select><p className="detail-muted">Selecting a group shares only activity counts with that group. Invite guests separately. Private event details remain restricted to the host, co-hosts and invited guests.</p>
        <EventTimeInput suggestedDate={suggestedDate}/>
        <label htmlFor="eventLocation">Location or viewing link (optional)</label><input id="eventLocation" name="location" maxLength={500} placeholder="Address, theater, or online viewing link"/>
        <label htmlFor="eventNotes">Message to guests (optional)</label><textarea id="eventNotes" name="notes" rows={3} maxLength={1000}/>
        <button type="submit" className="button-primary account-submit">Create Movie Night</button>
      </form> : <><p>Choose a movie from the catalog to plan your next gathering.</p><Link href="/movies" className="button-primary">Choose a Movie</Link></>}
    </section></>}<section id={section.id} style={{marginBottom:32}}>
        <h2 style={{marginBottom:16}}>{section.title}</h2>
        {!section.items.length && <p className="detail-muted">No events here yet.</p>}
        {section.items.map(event=>{
          const hosted = event.host_id===user.id;
          const assigned=(cohosts.data??[]).filter(c=>c.event_id===event.id);
          const cohost=assigned.some(c=>c.user_id===user.id);
          const manager=hosted||cohost;
          const active = !event.cancelled && Date.parse(event.starts_at)>now;
          const eventInvites = (invites.data ?? []).filter(i=>i.event_id===event.id);
          const external = (externalGuests.data??[]).filter(g=>g.event_id===event.id);
          const mine = eventInvites.find(i=>i.invitee_id===user.id);
          const available = ids.filter(id=>id!==event.host_id&&!eventInvites.some(i=>i.invitee_id===id));
          const movie = Array.isArray(event.movie)?event.movie[0]:event.movie;
          const host = Array.isArray(event.host)?event.host[0]:event.host;
          return <article id={"event-"+event.id} key={event.id} className="account-card omh-event-card">
            <div className="omh-event-status">{event.cancelled?"Cancelled":hosted?"You're hosting":cohost?"You're co-hosting":"You're invited"}</div>
            <div className="omh-event-hero">{movie?.poster_url&&<Link href={"/movies/"+event.movie_id} className="omh-event-poster-link"><img src={movie.poster_url} alt={(movie.title??"Movie")+" poster"} loading="lazy" className="omh-event-poster"/></Link>}<div className="omh-event-heading"><h3>{event.title}</h3><p><Link href={"/movies/"+event.movie_id} style={{color:"var(--burgundy)",textDecoration:"underline"}}>{movie?.title??"Movie"}</Link></p><p><EventTime value={event.starts_at}/></p><p>Hosted by {hosted?"you":host?.display_name??"Member"}</p>{manager&&event.family_group_id&&<p className="detail-muted">Group activity: {(groupOptions.data??[]).find(g=>g.id===event.family_group_id)?.name??"Selected family group"}</p>}</div></div>


            {event.location && <p className="omh-event-info"><strong>Location / viewing link:</strong> {event.location}</p>}
            {active&&<CalendarOptions id={event.id} title={event.title} startsAt={event.starts_at} runtime={movie?.runtime_minutes??null}/>}
            {event.notes && <p className="omh-event-notes">{event.notes}</p>}
            <nav className="omh-event-stage-nav" aria-label="Movie night stages"><a href={"#stage-before-"+event.id}>1. Before the Movie</a>{!event.cancelled&&<a href={"#stage-screening-"+event.id}>2. Movie Night</a>}<a href={"#stage-after-"+event.id}>3. After the Movie</a></nav>
            <section id={"stage-before-"+event.id} className="omh-event-stage" aria-label="Before the Movie"><div className="omh-stage-heading"><span aria-hidden="true">1</span><div><h4>Before the Movie</h4><p>Plan the evening, connect with guests and prepare for the feature.</p></div></div>
            {!hosted&&mine && <><p className="omh-event-response"><strong>Your RSVP:</strong> {mine.response==="pending"?"Awaiting response":mine.response==="declined"?"Can’t go":mine.response==="going"?"Going":"Maybe"}</p>{active && <form className="omh-event-rsvp" action={respondToMovieNight}>
              <input type="hidden" name="eventId" value={event.id}/>
              {[["going","Going"],["maybe","Maybe"],["declined","Can't Go"]].map(([value,label])=><button key={value} name="response" value={value} type="submit" aria-pressed={mine.response===value} className={mine.response===value?"button-primary":"button-secondary"}>{label}</button>)}
            </form>}</>}
            <GuestRoster rows={rosterRows.filter(r=>r.event_id===event.id)} error={Boolean(roster.error)}/>
            {manager&&<details className="omh-film-next-details" style={{marginTop:24}} open={selectedEvent===event.id&&Boolean(selectedFriend||query.message?.startsWith("Movie night created"))}><summary>Manage event &amp; invitations</summary>
            {manager&&active&&<details className="omh-film-next-details" style={{marginTop:16}}><summary>Edit Event</summary><form action={editMovieNight} className="account-form"><input type="hidden" name="eventId" value={event.id}/><label htmlFor={"edit-title-"+event.id}>Event name</label><input id={"edit-title-"+event.id} name="title" defaultValue={event.title} maxLength={120} required/><label htmlFor={"edit-movie-"+event.id}>Movie</label><select id={"edit-movie-"+event.id} name="movieId" defaultValue={event.movie_id} required>{!(catalog.data??[]).some(m=>m.id===event.movie_id)&&<option value={event.movie_id}>{movie?.title??"Current movie"}</option>}{(catalog.data??[]).map(m=><option key={m.id} value={m.id}>{m.title}{m.release_year?" ("+m.release_year+")":""}</option>)}</select><EditEventTimeInput value={event.starts_at} id={"edit-time-"+event.id}/><label htmlFor={"edit-location-"+event.id}>Location or viewing link</label><input id={"edit-location-"+event.id} name="location" defaultValue={event.location??""} maxLength={500}/><label htmlFor={"edit-notes-"+event.id}>Message to guests</label><textarea id={"edit-notes-"+event.id} name="notes" defaultValue={event.notes??""} maxLength={1000} rows={3}/><button className="button-primary">Save Event Changes</button></form></details>}
            {hosted&&active&&<details className="omh-film-next-details" style={{marginTop:16}}><summary>Manage Co-hosts ({assigned.length})</summary>{cohosts.error?<p>Unable to load co-hosts.</p>:<><p>Co-hosts can edit this movie night, invite guests, resend pending member invitations and see guest responses. Only you can appoint or remove co-hosts.</p>{assigned.map(c=><form key={c.user_id} action={setMovieNightCohost} style={{display:"flex",gap:12,alignItems:"center",marginBottom:8}}><input type="hidden" name="eventId" value={event.id}/><input type="hidden" name="memberId" value={c.user_id}/><input type="hidden" name="operation" value="remove"/><span>{nameById.get(c.user_id)??"Member"}</span><button className="button-secondary">Remove</button></form>)}{eventInvites.some(i=>!assigned.some(c=>c.user_id===i.invitee_id))?<form action={setMovieNightCohost} className="account-form"><input type="hidden" name="eventId" value={event.id}/><input type="hidden" name="operation" value="add"/><label htmlFor={"cohost-"+event.id}>Choose an invited member</label><select id={"cohost-"+event.id} name="memberId" required defaultValue=""><option value="" disabled>Select member</option>{eventInvites.filter(i=>!assigned.some(c=>c.user_id===i.invitee_id)).map(i=><option key={i.invitee_id} value={i.invitee_id}>{nameById.get(i.invitee_id)??"Member"}</option>)}</select><button className="button-primary">Assign Co-host</button></form>:<p>Invite a member first to appoint them as a co-host.</p>}</>}</details>}
            {manager ? <>
              <h4 style={{marginTop:16}}>Guest responses</h4>
              {!eventInvites.length&&!external.length && <p>No invitations yet.</p>}
              {eventInvites.map(i=>{const delivery=statusByEvent.get(event.id)?.get(i.invitee_id);return <div key={i.invitee_id} style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:10,marginBottom:8}}><span>{nameById.get(i.invitee_id)??"Member"} — {i.response}</span>{manager&&active&&ids.includes(i.invitee_id)&&<Link href={"/messages?friend="+i.invitee_id+"&event="+event.id} className="button-secondary">Send invitation in message</Link>}<small className="detail-muted">{delivery?deliveryLabels[delivery.delivery_status]??"Email status unavailable":"Email status unavailable"}</small>{active&&delivery?.can_retry&&<form action={retryMovieNightEmail}><input type="hidden" name="eventId" value={event.id}/><input type="hidden" name="guestId" value={i.invitee_id}/><button type="submit" className="button-primary">Retry Email</button></form>}{i.response==="pending"&&<small>Last invitation: <EventTime value={i.last_invited_at}/></small>}{manager&&active&&i.response==="pending"&&<form action={resendMovieNight}><input type="hidden" name="eventId" value={event.id}/><input type="hidden" name="guestId" value={i.invitee_id}/><button type="submit" className="button-secondary" disabled={Date.parse(i.last_invited_at)>now-86400000}>Resend Invite</button>{Date.parse(i.last_invited_at)>now-86400000&&<small className="detail-muted" style={{display:"block",marginTop:4}}>Available again: <EventTime value={new Date(Date.parse(i.last_invited_at)+86400000).toISOString()}/></small>}</form>}</div>})}
              {manager&&active&&eventInvites.some(i=>i.response==="pending")&&<form action={resendMovieNight} style={{marginTop:12}}><input type="hidden" name="eventId" value={event.id}/><button type="submit" className="button-secondary" disabled={!eventInvites.some(i=>i.response==="pending"&&Date.parse(i.last_invited_at)<=now-86400000)}>Resend All Pending Invitations</button><p className="detail-muted">Reminders are limited to once every 24 hours per guest. A disabled button means the cooldown has not ended; the invitation timestamp is not proof of email delivery.</p></form>}
              <h4 style={{marginTop:16}}>Guests invited by email</h4>
              {externalGuests.error?<p role="alert">Unable to load external guests.</p>:external.length?external.map(g=><div key={g.id} style={{padding:"8px 0",overflowWrap:"anywhere"}}><strong>{g.email}</strong> — {g.revoked_at?"Revoked":g.response}<div className="detail-muted">{g.last_invited_at?<><span>Last email: </span><EventTime value={g.last_invited_at}/></>: "Email not yet delivered"}</div>{active&&!g.revoked_at&&g.response==="pending"&&<form action={resendExternalMovieNight}><input type="hidden" name="eventId" value={event.id}/><input type="hidden" name="guestId" value={g.id}/><button className="button-secondary" disabled={!externalEmailConfigured()}>Resend / Retry Email</button></form>}</div>):<p className="detail-muted">No external guests yet.</p>}
              {manager&&active&&external.some(g=>!g.revoked_at&&g.response==="pending")&&<form action={resendExternalMovieNight} style={{marginTop:12}}><input type="hidden" name="eventId" value={event.id}/><button className="button-secondary" disabled={!externalEmailConfigured()}>Resend All Pending External Invitations</button><p className="detail-muted">Eligible failed emails may retry sooner; ordinary reminders have a 24-hour cooldown. Up to 20 guests per request.</p></form>}
              {manager&&active && <>
                {friendships.error || ownGroups.error || groupMembers.error || profiles.error ? <p>Unable to load eligible guests. Please refresh.</p> : available.length ? <form action={inviteToMovieNight} style={{marginTop:16}}>
                  <input type="hidden" name="eventId" value={event.id}/>
                  <fieldset className="omh-event-invite-options" style={{border:"1px solid var(--border)",padding:12,marginBottom:12}}><legend>Invite friends and family group members</legend>
                  {available.map(id=><label key={id} style={{display:"flex",alignItems:"center",gap:8,padding:5}}><input type="checkbox" name="friendId" value={id} defaultChecked={event.id===selectedEvent&&id===selectedFriend}/>{nameById.get(id)??"Member"}{familyIds.has(id)?" (Family group)":""}</label>)}
                  </fieldset><button type="submit" className="button-primary">Send Invitations</button>
                </form> : <p style={{marginTop:12}}>No additional friends or family group members to invite. <Link href="/friends">Manage friends</Link>.</p>}
                <details className="omh-film-next-details" style={{marginTop:16}}><summary>Invite by Email</summary><form action={inviteExternalGuests} className="account-form" style={{marginTop:12}}><input type="hidden" name="eventId" value={event.id}/><p>Invite guests who are not yet members. Enter up to 10 addresses, separated by commas or new lines.</p><label htmlFor={"guest-emails-"+event.id}>Guest email addresses</label><textarea id={"guest-emails-"+event.id} name="emails" rows={3} maxLength={2600} required placeholder="guest@example.com"/><label htmlFor={"guest-message-"+event.id}>Personal message (optional)</label><textarea id={"guest-message-"+event.id} name="message" rows={3} maxLength={500}/><p className="detail-muted">{externalEmailConfigured()?"Invitations are queued for immediate email processing.":"External email delivery is not configured. Invitations will remain queued."}</p><button type="submit" className="button-primary">{externalEmailConfigured()?"Send Email Invitations":"Queue Email Invitations"}</button></form></details>
                {hosted&&<form action={cancelMovieNight} style={{marginTop:16}}><input type="hidden" name="eventId" value={event.id}/><button type="submit" className="button-secondary">Cancel Event</button></form>}
              </>}
            </> : null}
            </details>}
            {!event.cancelled&&<MovieNightPrintables key={event.id+":"+event.movie_id} film={movie} eventTitle={event.title} startsAt={event.starts_at} canHost={manager} cast={[...new Set((movieCredits.data??[]).filter(c=>c.movie_id===event.movie_id&&/actor|actress|cast/i.test(c.credit_type??"")).map(c=>{const p=Array.isArray(c.person)?c.person[0]:c.person;return p?.name;}).filter((name):name is string=>typeof name==="string"&&name.length>0))].slice(0,6)}/>}
            {!event.cancelled&&<HollywoodExperience stage="before" film={movie} experiences={(filmExperiences.data??[]).filter(e=>e.movie_id===event.movie_id)} experienceError={Boolean(filmExperiences.error)}/>}
            {!event.cancelled&&<details className="omh-event-section omh-beyond-screen"><summary>A Taste of Hollywood <small className="detail-muted">Optional</small></summary><p>Enjoy a treat connected to a star of this film. Sources distinguish documented favorites from attributed recipes; serving ideas are our suggestions.</p>
              {starTreats.error||movieCredits.error?<p role="status">Star treats are temporarily unavailable.</p>:(starTreats.data??[]).filter(t=>actorCredits.some(c=>c.movie_id===event.movie_id&&c.person_id===t.person_id)).length?(starTreats.data??[]).filter(t=>actorCredits.some(c=>c.movie_id===event.movie_id&&c.person_id===t.person_id)).map(t=>{const credit=actorCredits.find(c=>c.movie_id===event.movie_id&&c.person_id===t.person_id);const person=Array.isArray(credit?.person)?credit?.person[0]:credit?.person;return <div key={t.id} style={{padding:"12px 0",borderBottom:"1px solid var(--border)"}}><h4>{t.treat_name}</h4><p><strong>{person?.name??"Cast member"}</strong> · {t.association==="documented_favorite"?"Documented favorite":"Attributed recipe"}</p><p>{t.historical_context}</p><p><strong>Serving idea:</strong> {t.serving_suggestion}</p>{t.source_url.startsWith("https://")&&<a href={t.source_url} target="_blank" rel="noopener noreferrer">{t.source_label} ↗</a>}</div>}):<p className="detail-muted">No sourced treats for this cast yet. Classic popcorn or a favorite family dessert is always an option; these are general suggestions, not star favorites.</p>}
              <p className="detail-muted">Check ingredients and guest allergies, and adapt historical recipes for modern food safety.</p>
            </details>}
            <BeyondTheScreen stage="before" eventId={event.id} movieId={event.movie_id} film={movie} saved={event.discussion_questions} biblical={event.biblical_perspective} canEdit={manager&&!event.cancelled} save={saveMovieNightQuestions}/>
            <EventDiscussion eventId={event.id} comments={discussionByEvent.get(event.id)??[]} error={Boolean(threads.error)} closed={event.cancelled} post={postEventComment} remove={removeEventComment}/>
            </section>
            {!event.cancelled&&<section id={"stage-screening-"+event.id} className="omh-event-stage" aria-label="Movie Night"><div className="omh-stage-heading"><span aria-hidden="true">2</span><div><h4>Movie Night</h4><p>Set the atmosphere, welcome your guests and enjoy the feature.</p></div></div>
            <p className="detail-muted">Watch the film using your own lawful access; choose any optional preshow entertainment.</p>
            <Link className="button-secondary" href={"/movies/"+event.movie_id}>Open featured movie →</Link>
            {!event.cancelled&&<HollywoodExperience stage="screening" film={movie} experiences={(filmExperiences.data??[]).filter(e=>e.movie_id===event.movie_id)} experienceError={Boolean(filmExperiences.error)}/>}
            </section>}
            <section id={"stage-after-"+event.id} className="omh-event-stage" aria-label="After the Movie"><div className="omh-stage-heading"><span aria-hidden="true">3</span><div><h4>After the Movie</h4><p>Reflect on the film, enjoy trivia and record your cinema memories.</p></div></div>
            <BeyondTheScreen stage="after" eventId={event.id} movieId={event.movie_id} film={movie} saved={event.discussion_questions} biblical={event.biblical_perspective} canEdit={manager&&!event.cancelled} save={saveMovieNightQuestions}/>
            {!event.cancelled&&<details className="omh-event-section omh-beyond-screen"><summary>Post-Movie Trivia <small className="detail-muted">Optional · Spoilers</small></summary>
              {!screeningEnded(event)?<p className="detail-muted">Questions become available after the scheduled screening ends.</p>:trivia.error?<p role="status">Trivia is temporarily unavailable. Please try again later.</p>:(trivia.data??[]).filter(q=>q.movie_id===event.movie_id).length?<><p className="detail-muted">Play casually or in teams. Read each question aloud and reveal the answer when everyone is ready. Award one point per correct answer.</p><ol>{(trivia.data??[]).filter(q=>q.movie_id===event.movie_id).slice(0,10).map(q=><li key={q.id} style={{marginBottom:12}}><strong>{q.prompt}</strong><details><summary>Reveal answer</summary><p>{q.answer}</p>{q.explanation&&<p className="detail-muted">{q.explanation}</p>}{typeof q.source_url==="string"&&q.source_url.startsWith("https://")&&<a href={q.source_url} target="_blank" rel="noopener noreferrer">Source</a>}</details></li>)}</ol></>:<p className="detail-muted">Film-specific trivia is not available for this movie yet.</p>}
            </details>}
            <details className="omh-film-next-details"><summary>Movie tools</summary><div className="omh-link-grid"><Link href={"/movies/"+event.movie_id+"#personal-rating"}>Rate this movie →</Link><Link href={"/my-movie-house/collection?mode=check&film="+event.movie_id+"#ownership-results"}>Check ownership →</Link>{featureVisible("/my-movie-house/library",hidden)&&!active&&!event.cancelled&&<Link href={"/my-movie-house/library?movie="+event.movie_id+"#diary"}>Log a viewing →</Link>}</div></details>
            {!event.cancelled&&event.family_group_id&&groupIds.includes(event.family_group_id)&&!catalog.error&&<PlanNextMovieNight groupId={event.family_group_id} startsAt={event.starts_at} movies={catalog.data??[]} currentMovieId={event.movie_id}/>}
            </section>
          </article>;
        })}
      </section></div>)}
      
      <p className="detail-muted">Showing up to 100 events. Times are displayed in your device's local timezone.</p>
    </>}
  </div></main>;
}
