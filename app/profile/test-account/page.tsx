import Link from "next/link";
import {cookies} from "next/headers";
import {preferenceCookieName} from "../../lib/feature-preferences-server";
import {redirect,notFound} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../../lib/supabase/server";
export const dynamic="force-dynamic";
async function reset(form:FormData){
 "use server";
 if(process.env.OMH_TEST_ACCOUNT_ENABLED!=="true")notFound();
 const s=await createClient();
 const {data:{user}}=await s.auth.getUser();
 if(!user)redirect("/login");
 const {data:eligible,error:checkError}=await s.rpc("omh_is_test_account");
 if(checkError||eligible!==true)notFound();
 if(form.get("confirmation")!=="RESET")redirect("/profile/test-account?error=confirm");
 const {error}=await s.rpc("omh_reset_test_account");
 if(error)redirect("/profile/test-account?error=reset");
 const jar=await cookies();jar.delete(preferenceCookieName(user.id));
 // The reset updates Auth metadata directly; refresh the session to avoid stale preferences.
 const {error:refreshError}=await s.auth.refreshSession();
 revalidatePath("/","layout");
 redirect("/profile/test-account?done="+(refreshError?"refresh":"1"));
}
export default async function TestAccount({searchParams}:{searchParams:Promise<{error?:string;done?:string}>}){
 if(process.env.OMH_TEST_ACCOUNT_ENABLED!=="true")notFound();
 const s=await createClient();
 const {data:{user}}=await s.auth.getUser();
 if(!user)redirect("/login");
 const {data:eligible,error}=await s.rpc("omh_is_test_account");
 if(error||eligible!==true)notFound();
 const p=await searchParams;
 return <main className="account-page"><div className="account-shell account-shell-narrow">
 <Link href="/profile" className="back-link">← My profile</Link><h1>Reset test account</h1>
 <p>This clears only your registered test account's personal data: ratings and history, reviews, watchlist, collection, diary, lists, follows, notification preferences, synchronized feature settings and profile details. Login credentials remain unchanged.</p>
 <p>Shared community actions are blocked. This is not a reset of the public website or an account deletion.</p>
 {p.done==="1"&&<p role="status" className="account-alert account-success">Test data reset completed.</p>}
 {p.done==="refresh"&&<p role="status" className="account-alert">Test data reset completed, but your session could not be refreshed. Sign out and sign back in before testing again.</p>}
 {p.error&&<p role="alert" className="account-alert account-error">{p.error==="confirm"?"Enter RESET to confirm.":"Reset did not complete. No success was reported."}</p>}
 <form action={reset} className="account-form"><label htmlFor="resetConfirmation">Type RESET to confirm</label><input id="resetConfirmation" name="confirmation" required autoComplete="off" maxLength={5}/><button type="submit" className="button-primary">Reset my test data</button></form>
 </div></main>;
}
