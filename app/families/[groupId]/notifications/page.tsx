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
 if(!["off","daily","weekly"].includes(frequency))redirect(back+"?error=Invalid");
 const kinds=categories.filter(([key])=>form.getAll("kinds").includes(key)).map(([key])=>key);
 const {error}=await s.from("omh_group_email_preferences").upsert({group_id:groupId,user_id:user.id,frequency: kinds.length?frequency:"off",kinds,updated_at:new Date().toISOString()},{onConflict:"group_id,user_id"});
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
 const [{data:group},{data:pref,error}]=await Promise.all([s.from("family_groups").select("name").eq("id",groupId).maybeSingle(),s.from("omh_group_email_preferences").select("frequency,kinds").eq("group_id",groupId).eq("user_id",user.id).maybeSingle()]);
 if(!group)notFound();
 return <main className="account-page omh-community-page"><div className="account-shell account-shell-narrow">
 <Link className="back-link" href={"/families/"+groupId}>← Back to group</Link>
 <div className="eyebrow">{group.name}</div><h1>Group Notification Settings</h1>
 <p className="account-intro">Choose which group activities you would like to hear about. These settings are personal to you and this group.</p>
 <section className="account-card"><h2>Email preferences</h2><p role="status">Email delivery is not active yet. You can save your preferences in advance. No emails will be sent until delivery is enabled. Immediate delivery is not available yet.</p>
 {q.saved&&<p className="account-alert account-success" role="status">Preferences saved.</p>}{q.error&&<p className="account-alert account-error" role="alert">Unable to save preferences. Try again.</p>}
 {error?<p role="alert">Preferences could not be loaded.</p>:<form className="account-form" action={save.bind(null,groupId)}>
 <fieldset style={{border:0,padding:0,display:"grid",gap:12}}><legend>Activities</legend>{categories.map(([key,label])=><label key={key} style={{display:"flex",alignItems:"center",gap:10}}><input style={{width:"auto"}} type="checkbox" name="kinds" value={key} defaultChecked={(pref?.kinds??[]).includes(key)}/>{label}</label>)}</fieldset>
 <label htmlFor="frequency">Email frequency</label><select id="frequency" name="frequency" defaultValue={pref?.frequency==="instant"?"off":pref?.frequency??"off"}><option value="off">No emails</option><option value="daily">Daily summary</option><option value="weekly">Weekly summary</option></select>
 <p className="detail-muted">Only activities you are authorized to see will be eligible. Some categories are still in development. You can turn email off at any time.</p><button className="button-primary" type="submit">Save preferences</button></form>}
 </section></div></main>;
}
