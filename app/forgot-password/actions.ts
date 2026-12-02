"use server";
import {headers,cookies} from "next/headers";
import {redirect} from "next/navigation";
import {trustedAuthOrigin} from "../lib/auth-redirect";
import {createClient} from "../lib/supabase/server";
import {readCaptchaToken,captchaConfigured} from "../lib/auth-captcha";
export async function requestPasswordReset(formData:FormData){
 const email=String(formData.get("email")??"").trim();
 if(email.length>254||!/^\S+@\S+\.\S+$/.test(email))redirect("/forgot-password?invalid=1");
 const captchaToken=readCaptchaToken(formData);
 if(captchaConfigured()&&!captchaToken)redirect("/forgot-password?captcha=1");
 const h=await headers();
 const host=h.get("x-forwarded-host")??h.get("host");
 const origin=trustedAuthOrigin(host);
 const jar=await cookies();
 jar.delete("omh-recovery-user");
 const s=await createClient();
 const {error}=await s.auth.resetPasswordForEmail(email,{captchaToken,redirectTo:origin+"/auth/callback?next=%2Freset-password"});
 if(error?.code==="captcha_failed")redirect("/forgot-password?captcha=1");
 if(error) {
  console.error("Password recovery request failed",error.code??error.status);
  // Keep account-specific outcomes indistinguishable to prevent enumeration.
  if(error.status && error.status >= 500) redirect("/forgot-password?unavailable=1");
 }
 redirect("/forgot-password?sent=1");
}
