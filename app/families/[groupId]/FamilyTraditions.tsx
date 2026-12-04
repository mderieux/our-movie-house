import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "../../lib/supabase/server";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Cadence="weekly"|"biweekly"|"monthly";
type Tradition={cadence:Cadence;next_date:string;anchor_day:number;next_host_id:string|null;updated_at:string};
type Volunteer={user_id:string;volunteered_at:string};
const cadenceLabels:Record<Cadence,string>={weekly:"Every week",biweekly:"Every two weeks",monthly:"Every month"};
const validDate=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&s>="1900-01-01"&&s<="2200-12-31"&&Number.isFinite(Date.parse(s+"T00:00:00Z"))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s;
const today=()=>new Date().toISOString().slice(0,10);
function nextDate(t:Tradition){
 const d=new Date(t.next_date+"T00:00:00Z");
 if(t.cadence==="monthly"){
  d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+1);
  const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
  d.setUTCDate(Math.min(t.anchor_day,last));
 }else d.setUTCDate(d.getUTCDate()+(t.cadence==="weekly"?7:14));
 return d.toISOString().slice(0,10);
}
function hostFor(t:Tradition,vs:Volunteer[]){return vs.find(v=>v.user_id===t.next_host_id)?.user_id??vs[0]?.user_id??null;}
async function traditionAction(groupId:string,form:FormData){
 "use server";
 if(!uuid.test(groupId))redirect("/families");
 const s=await createClient();
 const {data:{user}}=await s.auth.getUser();
 if(!user)redirect("/login");
 const {data:member,error:memberError}=await s.from("family_group_members").select("role").eq("group_id",groupId).eq("user_id",user.id).maybeSingle();
 if(memberError||!member)redirect("/families");
 const op=String(form.get("operation")??"");
 const focus=op==="log"||op==="remove_log"?"history":"schedule";
 const finish=(ok:boolean,message:string):never=>redirect("/families/"+groupId+"?familyNight=1&tradition="+focus+"&"+(ok?"message":"error")+"="+encodeURIComponent(message)+"#family-traditions");
 if(op==="volunteer"){
  const {error}=await s.from("omh_family_host_volunteers").insert({group_id:groupId,user_id:user.id});
  finish(!error||error.code==="23505",!error||error.code==="23505"?"You joined the host rotation.":"Unable to join the rotation.");
 }
 if(op==="leave"){
  const {error}=await s.from("omh_family_host_volunteers").delete().eq("group_id",groupId).eq("user_id",user.id);
  finish(!error,error?"Unable to leave the rotation.":"You left the host rotation.");
 }
 if(!["owner","admin"].includes(member.role))finish(false,"Only a group owner or administrator can manage traditions.");
 if(op==="save"){
  const cadence=String(form.get("cadence")??""),date=String(form.get("date")??"");
  if(!["weekly","biweekly","monthly"].includes(cadence)||!validDate(date))finish(false,"Choose a valid schedule and date.");
  const existing=await s.from("omh_family_traditions").select("group_id").eq("group_id",groupId).maybeSingle();
  if(existing.error)finish(false,"Unable to load schedule.");
  const values={cadence,next_date:date,anchor_day:Number(date.slice(8)),updated_at:new Date().toISOString()};
  const {error}=await (existing.data?s.from("omh_family_traditions").update(values).eq("group_id",groupId):s.from("omh_family_traditions").insert({group_id:groupId,...values}));
  finish(!error,error?"Unable to save schedule.":"Tradition saved.");
 }
 if(op==="stop"){
  if(form.get("confirm")!=="yes")finish(false,"Confirm stopping the recurring schedule.");
  const {error}=await s.from("omh_family_traditions").delete().eq("group_id",groupId);
  finish(!error,error?"Unable to stop the schedule.":"Recurring schedule stopped. Existing events and history are unchanged.");
 }
 if(op==="advance"){
  const [schedule,volunteers]=await Promise.all([s.from("omh_family_traditions").select("cadence,next_date,anchor_day,next_host_id,updated_at").eq("group_id",groupId).maybeSingle(),s.from("omh_family_host_volunteers").select("user_id,volunteered_at").eq("group_id",groupId).order("volunteered_at").order("user_id")]);
  if(schedule.error||volunteers.error||!schedule.data)finish(false,"Unable to load the current schedule.");
  const t=schedule.data as Tradition;
  if(String(form.get("version")??"")!==t.updated_at)finish(false,"The schedule changed. Review it and try again.");
  const vs=(volunteers.data??[]) as Volunteer[],current=hostFor(t,vs),idx=vs.findIndex(v=>v.user_id===current),next=vs.length?vs[(idx+1)%vs.length].user_id:null;
  let q=s.from("omh_family_traditions").update({next_date:nextDate(t),next_host_id:next,updated_at:new Date().toISOString()}).eq("group_id",groupId).eq("updated_at",t.updated_at);
  q=t.next_host_id?q.eq("next_host_id",t.next_host_id):q.is("next_host_id",null);
  const {data,error}=await q.select("group_id").maybeSingle();
  finish(!error&&!!data,error||!data?"The schedule changed or could not be advanced.":"Next gathering and suggested host updated.");
 }
 if(op==="log"){
  const film=String(form.get("movie")??""),date=String(form.get("date")??"");
  if(!uuid.test(film)||!validDate(date)||date>today())finish(false,"Choose a movie and a viewing date that has already occurred.");
  const {error}=await s.from("omh_family_viewing_history").insert({group_id:groupId,movie_id:film,watched_on:date});
  finish(!error,error?(error.code==="23505"?"This film is already recorded for that date.":"Unable to record viewing."):"Added to shared viewing history.");
 }
 if(op==="remove_log"){
  const id=String(form.get("entry")??"");
  if(!uuid.test(id)||form.get("confirm")!=="yes")finish(false,"Confirm removing this history entry.");
  const {data,error}=await s.from("omh_family_viewing_history").delete().eq("group_id",groupId).eq("id",id).select("id").maybeSingle();
  finish(!error&&!!data,error||!data?"Unable to remove this entry.":"Viewing history entry removed.");
 }
 finish(false,"Unknown action.");
}
export default async function FamilyTraditions({groupId,userId,canManage,members,catalog,focus}:{groupId:string;userId:string;canManage:boolean;focus?:string;members:{id:string;name:string}[];catalog:{id:string;title:string;release_year:number|null}[]}){
 const s=await createClient();
 const [schedule,volunteers,history]=await Promise.all([
 s.from("omh_family_traditions").select("cadence,next_date,anchor_day,next_host_id,updated_at").eq("group_id",groupId).maybeSingle(),
 s.from("omh_family_host_volunteers").select("user_id,volunteered_at").eq("group_id",groupId).order("volunteered_at").order("user_id"),
 s.from("omh_family_viewing_history").select("id,movie_id,watched_on,movie:movies(title,release_year)").eq("group_id",groupId).order("watched_on",{ascending:false}).order("id").limit(100)
 ]);
 const t=schedule.data as Tradition|null,vs=(volunteers.data??[]) as Volunteer[],host=t?hostFor(t,vs):null;
 const name=(id:string)=>id===userId?"You":members.find(m=>m.id===id)?.name??"Member";
 const mine=vs.some(v=>v.user_id===userId);
 const action=traditionAction.bind(null,groupId);
 const movieOptions=catalog.map(m=><option key={m.id} value={m.id}>{m.title}{m.release_year?" ("+m.release_year+")":""}</option>);
 return <div id="family-traditions" style={{marginTop:20}}>
  <details className="omh-film-next-details" open={focus==="schedule"?true:undefined}><summary>Recurring Movie Nights &amp; host rotation</summary>
  <p>Make a family tradition without automatically creating events or sending invitations. Choose a film and confirm each gathering in the regular Movie Night planner.</p>
  {schedule.error||volunteers.error?<p role="alert">Unable to load the tradition or host rotation.</p>:<>
  {t?<><p><strong>{cadenceLabels[t.cadence]}</strong> · Next suggested date: <time dateTime={t.next_date}>{t.next_date}</time></p><p>Suggested host: <strong>{host?name(host):"Any willing family member"}</strong></p><form action="/events#event-plan" method="get" className="account-form"><input type="hidden" name="group" value={groupId}/><input type="hidden" name="suggestedDate" value={t.next_date}/><label htmlFor="tradition-movie">Choose a film for this gathering</label><select id="tradition-movie" name="movie" required defaultValue=""><option value="" disabled>Choose a film</option>{movieOptions}</select><button className="button-primary" type="submit">Open Movie Night planner</button></form>{canManage&&<form action={action} className="account-form"><input type="hidden" name="version" value={t.updated_at}/><button className="button-secondary" name="operation" value="advance">Advance to next date and host</button><p className="detail-muted">Use after a gathering is arranged or skipped. No event will be created automatically.</p></form>}</>:<p className="detail-muted">No recurring schedule yet. One-time movie nights are always available.</p>}
  {canManage&&<details className="omh-film-next-details"><summary>{t?"Edit or stop recurring schedule":"Set up recurring schedule"}</summary><form action={action} className="account-form"><label htmlFor="tradition-cadence">Repeat</label><select id="tradition-cadence" name="cadence" defaultValue={t?.cadence??"weekly"}>{Object.entries(cadenceLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select><label htmlFor="tradition-date">Next date</label><input id="tradition-date" type="date" name="date" required defaultValue={t?.next_date??today()}/><button name="operation" value="save" className="button-primary">Save schedule</button></form>{t&&<form action={action} className="account-form"><label><input type="checkbox" name="confirm" value="yes" required/> Stop recurring suggestions (preserve past events and history)</label><button name="operation" value="stop" className="button-secondary">Stop schedule</button></form>}</details>}
  <h4>Volunteer host rotation</h4><p>Volunteering is optional. The next host is a suggestion, not an assignment; members can leave at any time.</p>
  {vs.length?<ol>{vs.map(v=><li key={v.user_id}>{name(v.user_id)}{host===v.user_id?" (next suggested host)":""}</li>)}</ol>:<p>No volunteers yet.</p>}
  <form action={action}><button name="operation" value={mine?"leave":"volunteer"} className="button-secondary">{mine?"Leave host rotation":"Volunteer to host"}</button></form>
  </>}
  </details>
  <details className="omh-film-next-details" open={focus==="history"?true:undefined}><summary>Shared viewing history</summary>
   <p>A record of movies your family confirms it watched together. It does not reveal private event details or personal viewing logs.</p>
   {history.error?<p role="alert">Unable to load shared viewing history.</p>:!(history.data??[]).length?<p className="detail-muted">No confirmed shared viewings yet.</p>:(history.data??[]).map(h=>{const movie=Array.isArray(h.movie)?h.movie[0]:h.movie;return <div key={h.id} className="omh-list-row"><div><strong><Link href={"/movies/"+h.movie_id}>{movie?.title??"Movie"}</Link></strong><p><time dateTime={h.watched_on}>{h.watched_on}</time></p></div>{canManage&&<details><summary>Remove</summary><form action={action} className="account-form"><input type="hidden" name="entry" value={h.id}/><label><input type="checkbox" name="confirm" value="yes" required/> Confirm removal</label><button name="operation" value="remove_log" className="button-secondary">Remove</button></form></details>}</div>;})}
   {canManage&&<form action={action} className="account-form"><label htmlFor="history-film">Record a movie watched together</label><select id="history-film" name="movie" defaultValue="" required><option value="" disabled>Choose a movie</option>{movieOptions}</select><label htmlFor="history-date">Date watched</label><input id="history-date" type="date" name="date" required defaultValue={today()} max={today()}/><button name="operation" value="log" className="button-primary">Record shared viewing</button></form>}
   <p className="detail-muted">Your existing family ratings are available below on this group page.</p>
  </details>
 </div>;
}
