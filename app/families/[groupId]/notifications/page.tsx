import Link from "next/link";
import {redirect,notFound} from "next/navigation";
import {createClient} from "../../../lib/supabase/server";

const categories=[
 ["member_joined","New members join"],
 ["rating","Shared movie ratings"],
 ["library_added","Shared library additions"],
 ["watchlist_added","Group watchlist additions"],
 ["recommendation","Group movie recommendations"],
 ["movie_night_scheduled","Group movie nights scheduled"],
 ["movie_night_changed","Group movie nights changed or canceled"],
 ["announcement","Group announcements"]
] as const;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function save(groupId:string,form:FormData){
 "use server";
 if(!uuid.test(groupId))notFound();
 const s=await createClient();
 const {data:{user}}=await s.auth.getUser();
 if(!user)redirect("/login");
 const back="/families/"+groupId+"/notifications";
 const {data:membership,error:membershipError}=await s.from("family_group_members").select("id").eq("group_id",groupId).eq("user_id",user.id).maybeSingle();
 if(membershipError||!membership)redirect("/families");
 const frequency=String(form.get("frequency")??"off");
 if(!["off","daily","weekly","instant"].includes(frequency))redirect(back+"?error=Invalid");
 const kinds=categories.filter(([key])=>form.getAll("kinds").includes(key)).map(([key])=>key);
 const {error}=await s.from("omh_group_email_preferences").upsert({group_id:groupId,user_id:user.id,frequency: kinds.length?frequency:"off",kinds,nomination_email:form.get("nomination_email")==="on",updated_at:new Date().toISOString()},{onConflict:"group_id,user_id"});
 redirect(back+(error?"?error=Save":"?saved=1"));
}
export default async function GroupNotifications({params,searchParams}:{params:Promise<{groupId:string}>;searchParams:Promise<{saved?:string;error?:string}>}){
 const {groupId}=await params;
 if(!uuid.test(groupId))notFound();
 const q=await searchParams,s=await createClient();
 const {data:{user}}=await s.auth.getUser();
 if(!user)redirect("/login");
 const {data:membership,error:membershipError}=await s.from("family_group_members").select("id").eq("group_id",groupId).eq("user_id",user.id).maybeSingle();
 if(membershipError||!membership)redirect("/families");
 const [{data:group},{data:pref,error}]=await Promise.all([s.from("family_groups").select("name").eq("id",groupId).maybeSingle(),s.from("omh_group_email_preferences").select("frequency,kinds,nomination_email").eq("group_id",groupId).eq("user_id",user.id).maybeSingle()]);
 if(!group)notFound();
 return <main className="account-page omh-community-page"><div className="account-shell account-shell-narrow">
 <Link className="back-link" href={"/families/"+groupId}>← Back to group</Link>
 <div className="eyebrow">{group.name}</div><h1>Group Notification Settings</h1>
 <p className="account-intro">Choose which group activities you would like to hear about. These settings are personal to you and this group.</p>
 <section className="account-card"><h2>Email preferences</h2><p role="status">Choose immediate updates, a daily or weekly summary, or no group emails. Delivery depends on eligible shared activity, your preferences and scheduled processing.</p>
 {q.saved&&<p className="account-alert account-success" role="status">Preferences saved.</p>}{q.error&&<p className="account-alert account-error" role="alert">Unable to save preferences. Try again.</p>}
 {error?<p role="alert">Preferences could not be loaded.</p>:<form className="account-form" action={save.bind(null,groupId)}>
 <fieldset style={{border:0,padding:0,display:"grid",gap:12}}><legend>Activities</legend>{categories.map(([key,label])=><label key={key} style={{display:"flex",alignItems:"center",gap:10}}><input style={{width:"auto"}} type="checkbox" name="kinds" value={key} defaultChecked={(pref?.kinds??[]).includes(key)}/>{label}</label>)}</fieldset>
 <label htmlFor="frequency">Group activity summary frequency</label><select id="frequency" name="frequency" defaultValue={pref?.frequency??"daily"}><option value="off">No activity summaries</option><option value="daily">Daily summary</option><option value="weekly">Weekly summary</option><option value="instant">Immediate updates</option></select>
 <fieldset style={{border:0,padding:0}}><legend>Family Movie Nights</legend><label style={{display:"flex",alignItems:"center",gap:10}}><input style={{width:"auto"}} type="checkbox" name="nomination_email" defaultChecked={pref?.nomination_email===true}/> Email me when someone nominates a movie in this group</label><p className="detail-muted">Optional individual nomination emails are separate from activity summaries. You can turn them off here at any time.</p></fieldset><p className="detail-muted">Only activities you are authorized to see are eligible. Immediate updates are attempted when qualifying activity occurs, with scheduled retry processing; delivery is not guaranteed to be instant. Daily and weekly summaries are processed on the scheduled job. You can turn email off at any time.</p><button className="button-primary" type="submit">Save preferences</button></form>}
 </section></div></main>;
}
