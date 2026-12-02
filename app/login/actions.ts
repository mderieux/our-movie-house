"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";
import {safeNextPath,trustedAuthOrigin} from "../lib/auth-redirect";
import {captchaToken,turnstileSiteKey} from "../lib/auth-captcha";

const validEmail=(email:string)=>email.length<=254&&/^\S+@\S+\.\S+$/.test(email);

function loginNotice(next:string,kind:"error"|"message",message:string):never { redirect("/login?"+new URLSearchParams({next,[kind]:message}).toString()); }

async function getSiteOrigin() {
  const h=await headers();
  return trustedAuthOrigin(h.get("x-forwarded-host")??h.get("host"));
}

export async function signUp(formData: FormData) {
  const displayName = String(formData.get("displayName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(String(formData.get("next") ?? "/profile"));

  if (!displayName || displayName.length>60 || !validEmail(email) || password.length < 8 || password.length>128) {
    loginNotice(next,"error","Enter your name and email, and use a password of 8 to 128 characters.");
  }

  const token=captchaToken(formData);
  if(turnstileSiteKey()&&!token)loginNotice(next,"error","Complete human verification and try again.");
  const supabase = await createClient();
  const origin = await getSiteOrigin();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      captchaToken: token,
      data: { display_name: displayName },
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) loginNotice(next,"error","Unable to create your account. Check your details or try again later.");
  loginNotice(next,"message","Check your email for the confirmation link.");
}

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(String(formData.get("next") ?? "/profile"));

  if(!validEmail(email)||!password||password.length>128)loginNotice(next,"error","Unable to sign in. Check your email and password or try again later.");
  const token=captchaToken(formData);
  if(turnstileSiteKey()&&!token)loginNotice(next,"error","Complete human verification and try again.");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password, options: {captchaToken:token} });

  if(error?.status===429)loginNotice(next,"error","Too many requests. Please try again later.");
  if (error) loginNotice(next,"error",error.code==="email_not_confirmed"?"Please confirm your email before signing in.":"Unable to sign in. Check your email and password or try again later.");

  revalidatePath("/", "layout");
  redirect(next);
}


export async function resendConfirmation(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const next = safeNextPath(String(formData.get("next") ?? "/profile"));

  if (!validEmail(email)) {
    loginNotice(next,"error","Please enter a valid email address.");
  }

  const token=captchaToken(formData);
  if(turnstileSiteKey()&&!token)loginNotice(next,"error","Complete human verification and try again.");
  const supabase = await createClient();
  const origin = await getSiteOrigin();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      captchaToken:token,
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    console.error("Confirmation resend failed",error.code??error.status);
  }

  loginNotice(next,"message","If that address has a pending signup, check your inbox and spam folder for a confirmation email.");
}
