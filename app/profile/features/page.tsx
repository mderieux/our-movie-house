import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "../../lib/supabase/server";
import {featureGroups} from "../../lib/feature-preferences";
import {getHiddenFeatures} from "../../lib/feature-preferences-server";
import {saveFeatures} from "./actions";
export const dynamic="force-dynamic";
export default async function FeatureSettings({searchParams}:{searchParams:Promise<{saved?:string}>}){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fprofile%2Ffeatures");
 const hidden=await getHiddenFeatures(user.id),p=await searchParams;
 return <main className="account-page"><div className="account-shell account-shell-narrow">
 <Link href="/profile" className="back-link">← Account</Link><h1>Customize My Movie House</h1>
 <p>Hide the features you do not use from your navigation, home shortcuts and personal dashboard. Your ratings, collections and other data stay intact. Settings are saved for your account on this browser; other devices can have their own layout.</p>
 <p>Movies, rating access, your collection, watchlist, account, notifications and this settings page remain available. All features can still be opened from the <Link href="/guide">feature guide</Link>. Hiding a feature does not change privacy or email settings.</p>
 {p.saved==="1"&&<p role="status" className="account-alert account-success">Your feature preferences were saved.</p>}
 <form action={saveFeatures} className="account-form"><fieldset style={{border:0,padding:0,margin:0}}><legend><strong>Check the features you want to hide</strong></legend>{featureGroups.map(g=><label key={g.id} style={{display:"flex",alignItems:"flex-start",gap:12,padding:"14px 0",borderBottom:"1px solid var(--border)"}}><input type="checkbox" name="hidden" value={g.id} defaultChecked={hidden.includes(g.id)} style={{width:"auto",marginTop:5}}/><span><strong>{g.label}</strong><small style={{display:"block"}}>{g.description}</small></span></label>)}</fieldset>
 <button className="button-primary" type="submit">Save my layout</button><button className="button-secondary" type="submit" name="reset" value="yes">Show all features</button></form>
 </div></main>;
}
