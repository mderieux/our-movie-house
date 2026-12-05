import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "../../lib/supabase/server";
import {featureGroups,featureMetadataKey,type FeatureId} from "../../lib/feature-preferences";
import {getHiddenFeatures} from "../../lib/feature-preferences-server";
import {saveFeatures} from "./actions";
export const dynamic="force-dynamic";
const sections:{title:string;description:string;ids:FeatureId[]}[]=[
 {title:"Our Movie House",description:"Shared cinema and home discovery.",ids:["home_recent","discover","history"]},
 {title:"My Movie House",description:"Your private dashboard and movie journey.",ids:["home_overview","home_watchlist","recommendations","statistics","extras"]},
 {title:"My Connections & Community",description:"Social features and shared activities.",ids:["community","activity_feed","monthly","movie_nights"]},
 {title:"Learn & Play",description:"Film study, challenges and trivia.",ids:["activities","trivia"]},
 {title:"My Catalog Poster Markers",description:"Personal indicators on movie posters.",ids:["poster_owned","poster_rated","poster_watchlist","poster_watched","poster_rewatch","poster_family"]},
];
export default async function FeatureSettings({searchParams}:{searchParams:Promise<{saved?:string;error?:string}>}){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fprofile%2Ffeatures");
 const hidden=await getHiddenFeatures(user),p=await searchParams;
 return <main className="account-page omh-feature-settings-page"><div className="account-shell account-shell-narrow">
 <Link href="/profile" className="back-link">← My Settings</Link><h1>Customize My Movie House</h1>
 <p>Choose which feature groups, homepage panels and activities appear in navigation, home shortcuts and dashboards. A checked box means show; an unchecked box means hide. Your ratings, collections and other data stay intact. Your preferences are saved to your signed-in account and apply on your other computers, phones and tablets when you open or refresh the site.</p>
 <p>Movies, rating access, your collection, watchlist, account, notifications and this settings page remain available. All features can still be opened from the <Link href="/guide">feature guide</Link>. Hiding a feature does not change privacy, activity consent, invitations or email settings. Trivia Battle has its own independent setting. To show Movie of the Month or Movie nights, enable Community and the corresponding feature. Turning off a group hides its related shortcuts even if an individual box is checked. The welcome checklist has its own hide and reopen controls.</p>
 {p.saved==="1"&&<p role="status" className="account-alert account-success">Your feature preferences were saved to your account.</p>}{p.error==="save"&&<p role="alert" className="account-alert account-error">Your account preferences could not be saved. Please try again.</p>}{!Array.isArray(user.user_metadata?.[featureMetadataKey])&&<p>Previously saved browser preferences are shown here if available. Save your layout once to synchronize these choices with your account.</p>}
 <form action={saveFeatures} className="account-form"><input type="hidden" name="layoutMode" value="show-v1"/>{sections.map(section=><fieldset key={section.title} className="account-card omh-feature-group"><legend><strong>{section.title}</strong></legend><p className="detail-muted">{section.description}</p>{section.ids.map(id=>{const g=featureGroups.find(item=>item.id===id)!;return <label key={g.id} className="omh-feature-choice" style={{display:"flex",alignItems:"flex-start",gap:12,padding:"14px 0",borderBottom:"1px solid var(--border)"}}><input type="checkbox" name="visible" value={g.id} defaultChecked={!hidden.includes(g.id)} style={{width:"auto",marginTop:5}}/><span><strong>{g.label}</strong><small style={{display:"block"}}>{g.description}</small></span></label>})}</fieldset>)}
 <button className="button-primary" type="submit">Save my layout</button></form>
 <form action={saveFeatures} className="account-card account-form"><h2>Restore feature defaults</h2><p>Show all features and poster markers again. This resets only the website feature visibility preferences. Your privacy, email preferences, layout mode on this device, records and account remain unchanged.</p><button className="button-secondary" type="submit" name="reset" value="yes">Restore default feature visibility</button></form>
 </div></main>;
}
