import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "../../lib/supabase/server";
import {featureGroups,featureMetadataKey} from "../../lib/feature-preferences";
import {getHiddenFeatures} from "../../lib/feature-preferences-server";
import {saveFeatures} from "./actions";
export const dynamic="force-dynamic";
export default async function FeatureSettings({searchParams}:{searchParams:Promise<{saved?:string;error?:string}>}){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fprofile%2Ffeatures");
 const hidden=await getHiddenFeatures(user),p=await searchParams;
 return <main className="account-page omh-feature-settings-page"><div className="account-shell account-shell-narrow">
 <Link href="/profile" className="back-link">← Account</Link><h1>Customize My Movie House</h1>
 <p>Choose which feature groups, homepage panels and activities appear in navigation, home shortcuts and dashboards. A checked box means show; an unchecked box means hide. Your ratings, collections and other data stay intact. Your preferences are saved to your signed-in account and apply on your other computers, phones and tablets when you open or refresh the site.</p>
 <p>Movies, rating access, your collection, watchlist, account, notifications and this settings page remain available. All features can still be opened from the <Link href="/guide">feature guide</Link>. Hiding a feature does not change privacy, activity consent, invitations or email settings. To show Trivia Battle, enable both Learning and games and Trivia Battle. To show Movie of the Month or Movie nights, enable Community and the corresponding feature. Turning off a group hides its related shortcuts even if an individual box is checked. The welcome checklist has its own hide and reopen controls.</p>
 {p.saved==="1"&&<p role="status" className="account-alert account-success">Your feature preferences were saved to your account.</p>}{p.error==="save"&&<p role="alert" className="account-alert account-error">Your account preferences could not be saved. Please try again.</p>}{!Array.isArray(user.user_metadata?.[featureMetadataKey])&&<p>Previously saved browser preferences are shown here if available. Save your layout once to synchronize these choices with your account.</p>}
 <form action={saveFeatures} className="account-form"><fieldset style={{border:0,padding:0,margin:0}}><legend><strong>Check the features you want to show</strong></legend><input type="hidden" name="layoutMode" value="show-v1"/>{featureGroups.map((g,i)=><div key={g.id}>{i===7&&<h2 style={{marginTop:24}}>Fine-tune your experience</h2>}<label className="omh-feature-choice" style={{display:"flex",alignItems:"flex-start",gap:12,padding:"14px 0",borderBottom:"1px solid var(--border)"}}><input type="checkbox" name="visible" value={g.id} defaultChecked={!hidden.includes(g.id)} style={{width:"auto",marginTop:5}}/><span><strong>{g.label}</strong><small style={{display:"block"}}>{g.description}</small></span></label></div>)}</fieldset>
 <button className="button-primary" type="submit">Save my layout</button><button className="button-secondary" type="submit" name="reset" value="yes">Show all features</button></form>
 </div></main>;
}
