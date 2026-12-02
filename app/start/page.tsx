import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "../lib/supabase/server";
import {normalizeWelcome,welcomeKey,welcomeSteps} from "../lib/welcome";
import {saveWelcome} from "./actions";
export default async function WelcomePage({searchParams}:{searchParams:Promise<{saved?:string;error?:string}>}){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fstart");
 const p=await searchParams,state=normalizeWelcome(user.user_metadata?.[welcomeKey]);
 return <main className="account-page"><div className="account-shell account-shell-narrow"><Link href="/" className="back-link">← Home</Link><div className="eyebrow">Welcome to Our Movie House</div><h1>Get started</h1><p className="account-intro">Explore at your own pace. This optional checklist is saved to your account, not this device. Mark each step when you have explored it; none is required to use the website.</p>
 {p.saved==="1"&&<p className="account-alert account-success" role="status">Your welcome checklist was saved.</p>}{p.error==="1"&&<p className="account-alert account-error" role="alert">Could not save your checklist. Please try again.</p>}
 <section className="account-card omh-welcome-progress"><h2>Your progress</h2><p>{state.done.length} of {welcomeSteps.length} steps marked complete</p><progress value={state.done.length} max={welcomeSteps.length} aria-label="Welcome checklist progress"/><p>Save your checkmarks before leaving this page. They are your own reminders, not automatic verification of the actions.</p></section>
 <form action={saveWelcome} className="account-form"><fieldset className="omh-welcome-steps"><legend>Explore your new Movie House</legend>{welcomeSteps.map(step=><div className="account-card omh-welcome-step" key={step.id}><label><input type="checkbox" name="done" value={step.id} defaultChecked={state.done.includes(step.id)}/><span><strong>{step.title}</strong><small>{step.description}</small></span></label><Link href={step.href} className="button-secondary">Explore →</Link></div>)}</fieldset><div className="omh-home-links"><button type="submit" name="intent" value="save" className="button-primary">Save progress</button><button type="submit" name="intent" value="dismiss" className="button-secondary">Save and hide from Home</button><button type="submit" name="intent" value="reset" className="button-secondary">Start over and show on Home</button></div></form>
 <p className="omh-section-note">You can always reopen this checklist from Account or the <Link href="/guide">feature guide</Link>. Hiding it does not delete data, change privacy or change any other feature preferences.</p></div></main>;
}
