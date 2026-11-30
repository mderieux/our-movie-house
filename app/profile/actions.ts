"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";

export async function updateProfile(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const displayName = String(formData.get("displayName") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();
  const avatarUrl = String(formData.get("avatarUrl") ?? "").trim();

  if (displayName.length>60||bio.length>2000||avatarUrl.length>2048) redirect("/profile?error=Profile+fields+are+too+long.");
  if(avatarUrl){
    let valid=false;
    try{const u=new URL(avatarUrl);valid=u.protocol==="https:"&&!u.username&&!u.password;}catch{}
    if(!valid)redirect("/profile?error=Use+a+valid+HTTPS+profile+photo+URL.");
  }
  if (!displayName) {
    redirect("/profile?error=Please%20enter%20a%20display%20name.");
  }

  const { error } = await supabase
    .from("profiles")
    .upsert(
      {
        id: user.id,
        display_name: displayName,
        bio: bio || null,
        avatar_url: avatarUrl || null,
      },
      { onConflict: "id" }
    );

  if (error) {
    redirect("/profile?error=Unable+to+save+profile.");
  }

  redirect("/profile?message=Your%20profile%20has%20been%20saved.");
}

export async function signOut() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) redirect(`/profile?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function changePassword(formData: FormData) {
  const current = String(formData.get("currentPassword") ?? "");
  const password = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");
  const fail = (message: string): never => redirect("/profile?error=" + encodeURIComponent(message) + "#password");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!current || password.length < 8 || password.length > 128) fail("Enter your current password and a new password of 8 to 128 characters.");
  if (password !== confirm) fail("The new passwords do not match.");
  if (password === current) fail("Choose a different new password.");
  if (!user.email) fail("Password changes require an email account.");
  const { data: verified, error: verifyError } = await supabase.auth.signInWithPassword({ email: user.email!, password: current });
  if (verifyError || verified.user?.id !== user.id) fail("Could not verify your current password.");
  const { error } = await supabase.auth.updateUser({ password });
  if (error) fail("Unable to change your password. Choose a stronger password or sign in again.");
  revalidatePath("/", "layout");
  redirect("/profile?message=Your%20password%20has%20been%20changed.#password");
}

export async function updateProfilePrivacy(formData: FormData) {
  const visibility=String(formData.get("visibility") ?? "");
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect("/login");
  if(!["private","connections","members"].includes(visibility)) redirect("/profile?error=Invalid%20privacy%20setting.#privacy");
  const {data,error}=await supabase.from("profiles").update({profile_visibility:visibility}).eq("id",user.id).select("id").maybeSingle();
  if(error || !data) redirect("/profile?error=Unable%20to%20save%20privacy%20settings.#privacy");
  revalidatePath("/","layout");
  redirect("/profile?message=Privacy%20settings%20saved.#privacy");
}

export async function updateDiscoverySettings(formData: FormData) {
  const username=String(formData.get("username")??"").trim().toLowerCase().replace(/^@/,"");
  const emailDiscoverable=formData.get("emailDiscoverable")==="on";
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect("/login");
  const fail=(message:string):never=>redirect("/profile?error="+encodeURIComponent(message)+"#discovery");
  if(username&&!/^[a-z0-9_]{3,30}$/.test(username)) fail("Username must be 3–30 letters, numbers or underscores.");
  const {data,error}=await supabase.from("profiles").update({username:username||null,email_discoverable:emailDiscoverable}).eq("id",user.id).select("id").maybeSingle();
  if(error?.code==="23505") fail("That username is already taken.");
  if(error||!data) fail("Unable to save discovery settings.");
  revalidatePath("/","layout");
  redirect("/profile?message=Discovery%20settings%20saved.#discovery");
}
