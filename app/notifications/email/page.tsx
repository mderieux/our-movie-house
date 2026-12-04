import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "../../lib/supabase/server";

const options=[
 ["movie_night_email","Movie night invitations, reminders, updates and cancellations"],
 ["family_invitation_email","Family group invitations"],
 ["friend_request_email","Friend requests"],
 ["event_rsvp_email","Guest RSVP responses"]
] as const;
async function save(form:FormData){
 "use server";
 const s=await createClient();
 const {data:{user}}=await s.auth.getUser();
 if(!user)redirect("/login?next=%2Fnotifications%2Femail");
 const values=Object.fromEntries(options.map(([key])=>[key,form.get(key)==="on"]));
 const {error}=await s.from("omh_direct_email_preferences").upsert({user_id:user.id,...values,updated_at:new Date().toISOString()},{onConflict:"user_id"});
 redirect("/notifications/email?"+(error?"error=1":"saved=1"));
}
async function disable(form:FormData){
 "use server";
 const s=await createClient();
 const {data:{user}}=await s.auth.getUser();
 if(!user)redirect("/login?next=%2Fnotifications%2Femail");
 const key=String(form.get("category")??"");
 if(!options.some(([k])=>k===key))redirect("/notifications/email?error=1");
 const {error}=await s.from("omh_direct_email_preferences").upsert({user_id:user.id,[key]:false,updated_at:new Date().toISOString()},{onConflict:"user_id"});
 redirect("/notifications/email?"+(error?"error=1":"saved=1"));
}
export default async function EmailSettings({searchParams}:{searchParams:Promise<{category?:string;saved?:string;error?:string}>}){
 const q=await searchParams,s=await createClient();
 const {data:{user}}=await s.auth.getUser();
 const category=options.find(([k])=>k===q.category);
 if(!user)redirect("/login?next="+encodeURIComponent("/notifications/email"+(category?"?category="+category[0]:"")));
 const {data,error}=await s.from("omh_direct_email_preferences").select("movie_night_email,family_invitation_email,friend_request_email,event_rsvp_email").eq("user_id",user.id).maybeSingle();
 return <main className="account-page omh-community-page"><div className="account-shell account-shell-narrow">
 <Link href="/notifications" className="back-link">← Back to Notifications</Link><div className="eyebrow">Stay connected</div><h1>Email Preferences</h1>
 <p className="account-intro">Choose which optional emails you receive. Turning off email does not turn off website notifications or essential account security messages.</p>
 {q.saved&&<p role="status" className="account-alert account-success">Email preferences saved.</p>}{q.error&&<p role="alert" className="account-alert account-error">Unable to save preferences.</p>}
 <section className="account-card"><h2>Direct notifications</h2><p>These choices control optional direct emails. Eligible messages are queued for delivery, with scheduled retries. Delivery requires a verified email address and is not guaranteed to be immediate.</p>
 {error?<p role="alert">Unable to load preferences.</p>:<>
 {category&&<form action={disable} className="account-form"><p>Turn off {category[1].toLowerCase()}?</p><input type="hidden" name="category" value={category[0]}/><button className="button-secondary">Turn off this email category</button></form>}
 <form action={save} className="account-form"><fieldset style={{border:0,padding:0,display:"grid",gap:12}}><legend>Receive emails for</legend>{options.map(([key,label])=><label key={key} style={{display:"flex",alignItems:"center",gap:10}}><input style={{width:"auto"}} type="checkbox" name={key} defaultChecked={data?.[key]??true}/>{label}</label>)}</fieldset><button className="button-primary">Save preferences</button></form></>}
 </section><section className="account-card" style={{marginTop:20}}><h2>Other email preferences</h2><p><Link href="/families">Manage summaries for each family group</Link></p><p><Link href="/notifications#notification-email">Movie of the Month email preferences</Link></p></section>
 </div></main>;
}
