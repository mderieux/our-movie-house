"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";
import {safeNextPath,trustedAuthOrigin} from "../lib/auth-redirect";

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

  if (!displayName || displayName.length>60 || !email || email.length>254 || password.length < 8 || password.length>128) {
    loginNotice(next,"error","Enter your name and email, and use a password of 8 to 128 characters.");
  }

  const supabase = await createClient();
  const origin = await getSiteOrigin();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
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

  if(email.length>254||!email||!password||password.length>128)loginNotice(next,"error","Unable to sign in. Check your email and password or try again later.");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) loginNotice(next,"error",error.code==="email_not_confirmed"?"Please confirm your email before signing in.":"Unable to sign in. Check your email and password or try again later.");

  revalidatePath("/", "layout");
  redirect(next);
}


export async function resendConfirmation(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const next = safeNextPath(String(formData.get("next") ?? "/profile"));

  if (!email) {
    loginNotice(next,"error","Please enter your email address.");
  }

  const supabase = await createClient();
  const origin = await getSiteOrigin();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    console.error("Confirmation resend failed",error.code??error.status);
  }

  loginNotice(next,"message","If that address has a pending signup, check your inbox and spam folder for a confirmation email.");
}
