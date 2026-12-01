import Link from "next/link";
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {createClient} from "../lib/supabase/server";
import {resetPassword} from "./actions";
export default async function ResetPassword({searchParams}:{searchParams:Promise<{invalid?:string;failed?:string}>}){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();const jar=await cookies();
 if(!user||jar.get("omh-recovery-user")?.value!==user.id)redirect("/forgot-password?invalid=link");
 const p=await searchParams;
 return <main className="account-page omh-auth-page"><div className="account-shell account-shell-narrow"><h1>Choose a new password</h1><section className="account-card"><p>Use a new password of at least eight characters.</p>{p.invalid&&<p role="alert">Passwords must match and contain 8–128 characters.</p>}{p.failed&&<p role="alert">Unable to update your password. Try a different password or request a new recovery link.</p>}<form action={resetPassword} className="account-form"><label htmlFor="password">New password</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required/><label htmlFor="confirm">Confirm new password</label><input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} maxLength={128} required/><button className="button-primary" type="submit">Reset password</button></form><Link href="/forgot-password">Request a new link</Link></section></div></main>;
}
