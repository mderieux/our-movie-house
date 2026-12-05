import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "../lib/supabase/server";
import {uuidPattern} from "../lib/seo";
import MemberAvatar from "../components/member-avatar";
import CatalogImage from "../components/catalog-image";
import MessageReadOnOpen from "../components/message-read-on-open";
import {EventTime} from "../events/EventTime";
import {sendMessage,markConversationRead,saveConversationPreference,saveMessagingSettings} from "./actions";
export const metadata={title:"My Messages",robots:{index:false,follow:false}};
type Message={id:string;sender_id:string;recipient_id:string;body:string;created_at:string;read_at:string|null;movie_id:string|null;event_id:string|null;share_kind:string};
type Person={id:string;display_name:string;avatar_url:string|null};
export default async function Messages({searchParams}:{searchParams:Promise<{friend?:string;page?:string;error?:string;filter?:string;movie?:string;event?:string;q?:string}>}){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fmessages");
 const p=await searchParams,peer=typeof p.friend==="string"&&uuidPattern.test(p.friend)&&p.friend!==user.id?p.friend:null,page=Math.max(1,Math.min(10000,Math.floor(Number(p.page)||1))),size=50;
 const archivedView=p.filter==="archived";
 const query=typeof p.q==="string"?p.q.trim().slice(0,100):"";
 const filmId=typeof p.movie==="string"&&uuidPattern.test(p.movie)?p.movie:null,eventId=typeof p.event==="string"&&uuidPattern.test(p.event)?p.event:null;
 const shareQuery=filmId?"&movie="+filmId:eventId?"&event="+eventId:"";
 const [friends,recent,test,prefs,settings,permission]=await Promise.all([
  s.from("friendships").select("user_low_id,user_high_id").or("user_low_id.eq."+user.id+",user_high_id.eq."+user.id),
  s.from("omh_direct_messages").select("sender_id,recipient_id,created_at").or("sender_id.eq."+user.id+",recipient_id.eq."+user.id).order("created_at",{ascending:false}).limit(200),
  s.rpc("omh_is_test_account"),
  s.from("omh_dm_preferences").select("peer_id,archived,blocked").eq("user_id",user.id),
  s.from("omh_dm_settings").select("accepts_messages").eq("user_id",user.id).maybeSingle(),
  peer?s.rpc("omh_can_message",{p_peer:peer}):Promise.resolve({data:false,error:null})
 ]);
 const preferences=new Map<string,{archived:boolean;blocked:boolean}>((prefs.data??[]).map(v=>[v.peer_id,{archived:v.archived,blocked:v.blocked}]));
 const selectedPreference=peer?preferences.get(peer):undefined;
 const friendIds=new Set<string>((friends.data??[]).map(f=>f.user_low_id===user.id?f.user_high_id:f.user_low_id));
 const recentIds=(recent.data??[]).map(m=>m.sender_id===user.id?m.recipient_id:m.sender_id);
 const ids=[...new Set([...recentIds,...friendIds,...(peer?[peer]:[])])];
 const conversation=peer?await s.from("omh_direct_messages").select("id,sender_id,recipient_id,body,created_at,read_at,movie_id,event_id,share_kind",{count:"exact"}).or("and(sender_id.eq."+user.id+",recipient_id.eq."+peer+"),and(sender_id.eq."+peer+",recipient_id.eq."+user.id+")").order("created_at",{ascending:false}).order("id",{ascending:false}).range((page-1)*size,page*size-1):null;
 const allowed=Boolean(peer&&(friendIds.has(peer)||(!conversation?.error&&(conversation?.count??0)>0)));
 const visibleIds=ids.filter(id=>id!==peer||allowed);
 const inboxIds=visibleIds.filter(id=>Boolean(preferences.get(id)?.archived)===archivedView);
 const [profiles,unread,familySummary]=await Promise.all([
  visibleIds.length?s.from("omh_member_directory").select("id,display_name,avatar_url").in("id",visibleIds):Promise.resolve({data:[] as Person[],error:null}),
  s.from("omh_direct_messages").select("sender_id").eq("recipient_id",user.id).is("read_at",null).limit(1000),
  s.rpc("omh_family_message_summary")
 ]);
 const familyCount=(familySummary.data??[]).reduce((sum:number,row:{unread_count:number|string;muted:boolean})=>sum+(row.muted?0:Number(row.unread_count)||0),0);
 const people=new Map<string,Person>((profiles.data??[]).map((v:Person)=>[v.id,v]));
 const matchingIds=inboxIds.filter(id=>!query||(people.get(id)?.display_name??"Member").toLocaleLowerCase().includes(query.toLocaleLowerCase()));
 const counts=new Map<string,number>();for(const m of unread.data??[])counts.set(m.sender_id,(counts.get(m.sender_id)??0)+1);
 const selected=peer?people.get(peer):undefined,canSend=Boolean(peer&&friendIds.has(peer)&&!test.error&&test.data===false&&!permission.error&&permission.data===true);
 const list=(conversation?.data??[]) as Message[];
 const filmIds=[...new Set([...list.flatMap(m=>m.movie_id?[m.movie_id]:[]),...(filmId?[filmId]:[])])];
 const eventIds=[...new Set([...list.flatMap(m=>m.event_id?[m.event_id]:[]),...(eventId?[eventId]:[])])];
 const ratingIds=list.filter(m=>m.share_kind==="rating").map(m=>m.id);
 type Film={id:string;title:string;release_year:number|null;poster_url:string|null};
 type Event={id:string;title:string;cancelled:boolean};
 const [films,events,sharedRatings,ownRating,existingInvite]=await Promise.all([
  filmIds.length?s.from("movies").select("id,title,release_year,poster_url").in("id",filmIds):Promise.resolve({data:[] as Film[],error:null}),
  eventIds.length?s.from("movie_nights").select("id,title,cancelled").in("id",eventIds):Promise.resolve({data:[] as Event[],error:null}),
  ratingIds.length?s.rpc("omh_dm_visible_ratings",{p_messages:ratingIds}):Promise.resolve({data:[] as {message_id:string;score:number}[],error:null}),
  filmId?s.from("ratings").select("score").eq("user_id",user.id).eq("movie_id",filmId).maybeSingle():Promise.resolve({data:null,error:null}),
  eventId&&peer?s.from("movie_night_invitations").select("event_id").eq("event_id",eventId).eq("invitee_id",peer).maybeSingle():Promise.resolve({data:null,error:null})
 ]);
 const filmMap=new Map<string,Film>((films.data??[]).map((f:Film)=>[f.id,f]));
 const eventMap=new Map<string,Event>((events.data??[]).map((e:Event)=>[e.id,e]));
 const ratingMap=new Map<string,number>((sharedRatings.data??[]).map((v:{message_id:string;score:number})=>[v.message_id,Number(v.score)]));
 const shareFilm=filmId?filmMap.get(filmId):undefined,shareEvent=eventId?eventMap.get(eventId):undefined;
 const canShareEvent=Boolean(shareEvent&&!shareEvent.cancelled&&existingInvite.data&&!existingInvite.error);
 return <main className="section"><div className="container">
  <Link href="/friends" className="back-link">← My Friends</Link><h1 className="omh-page-title">My Messages</h1><p className="account-intro">Private conversations between accepted friends.</p><p className="omh-home-links"><Link href="/messages/family" className="button-secondary">Family group conversations {familyCount>0&&<span className="omh-notice">{familyCount} unread</span>} →</Link></p>
  {typeof p.error==="string"&&<p role="alert" className="account-alert account-error">{p.error.slice(0,250)}</p>}
  {(friends.error||recent.error||profiles.error||unread.error||prefs.error||settings.error)&&<p role="alert">Some inbox details are temporarily unavailable.</p>}
  {shareFilm&&!peer&&<p className="account-card">Choose a friend to share <strong>{shareFilm.title}</strong> with.</p>}
  {shareEvent&&!peer&&<p className="account-card">Choose a friend who is already invited to <strong>{shareEvent.title}</strong>.</p>}
  <style>{`.omh-dm-layout{display:grid;grid-template-columns:minmax(200px,1fr) minmax(0,2fr);gap:20px;align-items:start}.omh-dm-list{display:grid;gap:8px;max-height:620px;overflow:auto}.omh-dm-peer{display:flex;align-items:center;gap:10px;min-width:0;padding:10px;border:1px solid var(--border);border-radius:6px}.omh-dm-peer[aria-current=page]{border-color:var(--burgundy);background:var(--background)}.omh-dm-peer strong{overflow-wrap:anywhere}.omh-dm-thread{display:flex;flex-direction:column;gap:12px;min-width:0;margin:16px 0}.omh-dm-bubble{max-width:85%;align-self:flex-start;border:1px solid var(--border);background:var(--background);border-radius:12px;padding:10px 14px;overflow-wrap:anywhere}.omh-dm-bubble[data-mine=true]{align-self:flex-end;background:var(--burgundy);color:white}.omh-dm-bubble p{white-space:pre-wrap;margin:0}.omh-dm-bubble small{display:block;margin-top:6px;font-size:11px;opacity:.9}.omh-dm-compose textarea{width:100%;min-height:88px;font:inherit}.omh-dm-peer .omh-notice{margin-left:auto;flex:none}.omh-dm-attachment{display:flex;align-items:center;gap:12px;min-width:0;margin-top:10px;padding:10px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--foreground)}.omh-dm-attachment img{width:54px;height:auto;aspect-ratio:2/3;object-fit:cover;border-radius:4px}.omh-dm-attachment strong{display:block;overflow-wrap:anywhere}.omh-dm-attachment a{color:var(--burgundy);text-decoration:underline}@media(max-width:720px){.omh-dm-layout{grid-template-columns:1fr}.omh-dm-layout[data-selected=true] .omh-dm-sidebar{display:none}}`}</style>
  <div className="omh-dm-layout" data-selected={allowed}>
   <aside className="account-card omh-dm-sidebar"><h2>Conversations</h2><nav className="omh-library-tabs" aria-label="Message inbox filters"><Link href="/messages" aria-current={!archivedView?"page":undefined}>Inbox</Link><Link href="/messages?filter=archived" aria-current={archivedView?"page":undefined}>Archived</Link></nav><form method="get" action="/messages" className="account-form" style={{margin:"10px 0"}}>{archivedView&&<input type="hidden" name="filter" value="archived"/>}{filmId&&<input type="hidden" name="movie" value={filmId}/>} {eventId&&<input type="hidden" name="event" value={eventId}/>}<label htmlFor="conversation-search">Find a conversation</label><input id="conversation-search" type="search" name="q" maxLength={100} defaultValue={query} placeholder="Search friends by name"/><div className="omh-home-links"><button className="button-secondary" type="submit">Search</button>{query&&<Link href={"/messages?"+(archivedView?"filter=archived":"")+shareQuery}>Clear</Link>}</div></form><div className="omh-dm-list">{matchingIds.length?matchingIds.map(id=><Link className="omh-dm-peer" key={id} href={"/messages?friend="+id+(archivedView?"&filter=archived":"")+shareQuery} aria-current={peer===id?"page":undefined}><span className="friend-avatar"><MemberAvatar src={people.get(id)?.avatar_url} name={people.get(id)?.display_name}/></span><strong>{people.get(id)?.display_name??"Member"}</strong>{Boolean(counts.get(id))&&<span className="omh-notice">{counts.get(id)}</span>}</Link>):<p>{query?"No matching conversations.":archivedView?"No archived conversations.":"No conversations in this inbox."} <Link href="/friends">My Friends →</Link></p>}</div></aside>
   <section className="account-card"><Link href="/messages">All conversations →</Link>
    {allowed&&peer?<>{!conversation?.error&&<MessageReadOnOpen userId={user.id} ids={list.filter(m=>m.recipient_id===user.id&&!m.read_at).map(m=>m.id)}/>}<h2>{selected?.display_name??"Private conversation"}</h2><details className="omh-secondary-section"><summary>Conversation options</summary><div className="omh-home-links"><form action={saveConversationPreference}><input type="hidden" name="peer" value={peer}/><button className="button-secondary" type="submit" name="operation" value={selectedPreference?.archived?"restore":"archive"}>{selectedPreference?.archived?"Restore to inbox":"Archive conversation"}</button></form><form action={saveConversationPreference}><input type="hidden" name="peer" value={peer}/><button className="button-secondary" type="submit" name="operation" value={selectedPreference?.blocked?"unblock":"block"}>{selectedPreference?.blocked?"Unblock":"Block messaging"}</button></form></div><p className="detail-muted">Archiving is private to you. Blocking stops new messages in both directions; existing messages remain visible.</p></details>
    {conversation?.error?<p role="alert">Messages could not be loaded.</p>:<><div className="omh-home-links">{page>1&&<Link href={"/messages?friend="+peer+"&page="+(page-1)}>Newer messages →</Link>}{(conversation?.count??0)>page*size&&<Link href={"/messages?friend="+peer+"&page="+(page+1)}>← Older messages</Link>}<Link href={"/messages?friend="+peer}>Refresh conversation</Link></div>
    {list.length===0?<p>Start the conversation with a friendly message.</p>:<div className="omh-dm-thread">{[...list].reverse().map(m=><article className="omh-dm-bubble" key={m.id} data-mine={m.sender_id===user.id}><p>{m.body}</p>{m.share_kind!=="text"&&<div className="omh-dm-attachment">{m.movie_id&&filmMap.get(m.movie_id)?<>{filmMap.get(m.movie_id)?.poster_url&&<CatalogImage thumbnailWidth={330} src={filmMap.get(m.movie_id)!.poster_url!} alt="" width={54} height={81}/>}<div><small>{m.share_kind==="recommendation"?"Movie recommendation":m.share_kind==="rating"?"Shared rating":"Shared movie"}</small><strong><Link href={"/movies/"+m.movie_id}>{filmMap.get(m.movie_id)?.title}</Link></strong><small>{filmMap.get(m.movie_id)?.release_year}</small>{m.share_kind==="rating"&&<p>{ratingMap.has(m.id)?ratingMap.get(m.id)!.toFixed(3)+" / 10":"Rating is private or unavailable"}</p>}</div></>:m.event_id&&eventMap.get(m.event_id)?<div><small>Movie night invitation</small><strong><Link href={"/events?event="+m.event_id+"#event-"+m.event_id}>{eventMap.get(m.event_id)?.title}</Link></strong>{eventMap.get(m.event_id)?.cancelled&&<small>Cancelled</small>}</div>:<small>Shared item is no longer available.</small>}</div>}<small>{m.sender_id===user.id?"You":selected?.display_name??"Friend"} · <EventTime value={m.created_at}/>{m.sender_id===user.id?(m.read_at?" · Read":" · Sent"):""}</small></article>)}</div>}</>}
    {(counts.get(peer)??0)>0&&<form action={markConversationRead}><input type="hidden" name="peer" value={peer}/><button className="button-secondary" type="submit">Mark conversation read</button></form>}
    {canSend?<form action={sendMessage} className="account-form omh-dm-compose"><input type="hidden" name="peer" value={peer}/>{shareFilm?<><input type="hidden" name="movie_id" value={shareFilm.id}/><div className="omh-dm-attachment">{shareFilm.poster_url&&<CatalogImage thumbnailWidth={330} src={shareFilm.poster_url} alt="" width={54} height={81}/>}<div><strong>{shareFilm.title}</strong><small>{shareFilm.release_year}</small><Link href={"/messages?friend="+peer}>Remove attachment</Link></div></div><label htmlFor="share-kind">Share as</label><select id="share-kind" name="share_kind" defaultValue="movie"><option value="movie">Share movie</option><option value="recommendation">Recommend movie</option>{!ownRating.error&&ownRating.data?.score!=null&&<option value="rating">Share my rating (subject to privacy settings)</option>}</select></>:canShareEvent&&shareEvent?<><input type="hidden" name="event_id" value={shareEvent.id}/><input type="hidden" name="share_kind" value="event"/><div className="omh-dm-attachment"><div><strong>{shareEvent.title}</strong><small>Existing movie night invitation</small><Link href={"/messages?friend="+peer}>Remove attachment</Link></div></div></>:eventId?<p role="status">This friend must already be invited to the event. <Link href="/events">Manage invitations →</Link></p>:<p className="detail-muted"><Link href="/movies">Choose a movie from the catalog →</Link></p>}<label htmlFor="message-body">{shareFilm||canShareEvent?"Add a message (optional)":"Write a message"}</label><textarea id="message-body" name="body" maxLength={2000} required={!shareFilm&&!canShareEvent} placeholder="Write a message…" /><button className="button-primary" type="submit" disabled={Boolean(eventId&&!canShareEvent&&!shareFilm)}>Send {shareFilm||canShareEvent?"attachment":"message"}</button></form>:<p className="detail-muted">Messaging is unavailable between these accounts, or messaging has been turned off.</p>}</>:<><h2>{peer?"Conversation unavailable":"Select a conversation"}</h2><p>Choose an accepted friend to begin, or return to an existing conversation.</p><Link className="button-secondary" href="/friends">My Friends</Link></>}
   </section>
  </div>
  <details className="account-card omh-secondary-section" style={{marginTop:20}}><summary>Messaging privacy settings</summary>{settings.error?<p role="alert">Settings temporarily unavailable.</p>:<form action={saveMessagingSettings} className="account-form"><label><input name="accepts_messages" type="checkbox" value="yes" defaultChecked={settings.data?.accepts_messages!==false}/> Allow direct messaging with accepted friends</label><p className="detail-muted">Turning this off pauses one-to-one messages. Your family group conversations and existing message history are unaffected.</p><button className="button-secondary" type="submit">Save messaging settings</button></form>}</details>
 </div></main>;
}
