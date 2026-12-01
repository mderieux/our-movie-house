"use server";
import {headers,cookies} from "next/headers";
import {redirect} from "next/navigation";
import {trustedAuthOrigin} from "../lib/auth-redirect";
import {createClient} from "../lib/supabase/server";

export async function requestPasswordReset(formData:FormData){
 const email=String(formData.get("email")??"").trim().toLowerCase();
 if(email.length>254||!/^\S+@\S+\.\S+$/.test(email))redirect("/forgot-password?invalid=email");
 const h=await headers();
 const origin=trustedAuthOrigin(h.get("x-forwarded-host")??h.get("host"));
 const s=await createClient();
 const {error}=await s.auth.resetPasswordForEmail(email,{redirectTo:origin+"/auth/callback?next=%2Freset-password"});
 if(error){
  console.error("Password recovery request failed",error.code??error.status);
  if(error.status===429||error.code==="over_email_send_rate_limit"||error.code==="over_request_rate_limit")redirect("/forgot-password?retry=1");
  if(error.code!=="user_not_found")redirect("/forgot-password?unavailable=1");
 }
 redirect("/forgot-password?sent=1");
}

// Only a submitted, valid, single-use recovery token can authorize password recovery.
// Opening the email landing page alone does not consume its token.
export async function confirmPasswordRecovery(formData:FormData){
 const tokenHash=String(formData.get("token_hash")??"");
 if(!/^[A-Za-z0-9_-]{20,256}$/.test(tokenHash))redirect("/forgot-password?invalid=link");
 const s=await createClient();
 const {data,error}=await s.auth.verifyOtp({token_hash:tokenHash,type:"recovery"});
 if(error||!data.user||!data.session){
  console.error("Password recovery verification failed",error?.code??error?.status??"missing_session");
  redirect("/forgot-password?invalid=link");
 }
 const jar=await cookies();
 jar.set("omh-recovery-user",data.user.id,{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:600});
 redirect("/reset-password");
}
