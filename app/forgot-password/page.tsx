import Link from "next/link";
import type {Metadata} from "next";
import {requestPasswordReset,confirmPasswordRecovery} from "./actions";

export const metadata:Metadata={title:"Recover your password",robots:{index:false,follow:false},referrer:"no-referrer"};

export default async function ForgotPassword({searchParams}:{searchParams:Promise<{sent?:string;invalid?:string;retry?:string;unavailable?:string;token_hash?:string}>}){
 const p=await searchParams;
 const token=typeof p.token_hash==="string"&&/^[A-Za-z0-9_-]{20,256}$/.test(p.token_hash)?p.token_hash:null;
 return <main className="account-page omh-auth-page"><div className="account-shell account-shell-narrow"><Link className="back-link" href="/login">← Back to sign in</Link>
 {token?<><h1>Continue password recovery</h1><section className="account-card"><p>Confirm that you want to reset the password for the account associated with this email link.</p><form action={confirmPasswordRecovery} className="account-form"><input type="hidden" name="token_hash" value={token}/><button className="button-primary" type="submit">Continue to choose a new password</button></form><Link href="/forgot-password" prefetch={false}>Request a new link instead</Link></section></>:<>
 <h1>Forgot your password?</h1><section className="account-card"><p>Enter the email address associated with your existing account. You do not need to register again. Use your newest recovery email; if it uses the original recovery link, open it in the same browser where you requested it.</p>
 {p.sent&&<p role="status" className="account-alert account-success">If an eligible account exists, a password reset email has been requested. Check your inbox and spam folder. Wait at least a minute before requesting another link.</p>}
 {(p.invalid==="link"||(p.token_hash&&!token))&&<p role="alert" className="account-alert account-error">This recovery link could not be verified. It may have expired, already been used, or opened in a different browser. Request a new link and use only the newest email.</p>}
 {(p.invalid==="email"||p.invalid==="1")&&<p role="alert" className="account-alert account-error">Please enter a valid email address.</p>}
 {p.retry&&<p role="alert" className="account-alert account-error">Too many recovery requests. Wait at least 60 seconds before trying again; a longer email delivery limit may apply. Check your inbox and spam folder for the previous email.</p>}
 {p.unavailable&&<p role="alert" className="account-alert account-error">We could not process the recovery request right now. Please try again later.</p>}
 <form action={requestPasswordReset} className="account-form"><label htmlFor="recoveryEmail">Email address</label><input id="recoveryEmail" name="email" type="email" inputMode="email" autoCapitalize="none" spellCheck={false} autoComplete="email" maxLength={254} required/><button className="button-primary" type="submit">{p.sent||p.retry||p.invalid==="link"?"Request a new password reset link":"Send password reset link"}</button></form></section></>}
 </div></main>;
}
