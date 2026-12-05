"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";
import {validProfileAvatar} from "../lib/profile-avatar";
import {readCaptchaToken,captchaConfigured} from "../lib/auth-captcha";

export async function updateProfile(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const displayName = String(formData.get("displayName") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();
  const avatarUrl = String(formData.get("avatarUrl") ?? "").trim();

  if (displayName.length>60||bio.length>2000) redirect("/profile?error=Profile+fields+are+too+long.");
  if(!validProfileAvatar(avatarUrl))redirect("/profile?error=Choose+a+valid+profile+picture.");
  if (!displayName) {
    redirect("/profile?error=Please%20enter%20a%20display%20name.");
  }

  const fields = { display_name: displayName, bio: bio || null, avatar_url: avatarUrl || null };
  const updated = await supabase.from("profiles").update(fields).eq("id", user.id).select("id").maybeSingle();
  if (updated.error) {
    console.error("Profile update failed:", updated.error.code);
    redirect("/profile?error=Unable+to+save+profile.#profile-account");
  }
  if (!updated.data) {
    const inserted = await supabase.from("profiles").insert({ id: user.id, ...fields }).select("id").single();
    if (inserted.error || !inserted.data) {
      console.error("Profile creation failed:", inserted.error?.code);
      redirect("/profile?error=Unable+to+save+profile.#profile-account");
    }
  }

  revalidatePath("/","layout");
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
  if (!current || current.length > 128 || password.length < 8 || password.length > 128) fail("Enter your current password and a new password of 8 to 128 characters.");
  if (password !== confirm) fail("The new passwords do not match.");
  if (password === current) fail("Choose a different new password.");
  if (!user.email) fail("Password changes require an email account.");
  const captchaToken=readCaptchaToken(formData);
  if(captchaConfigured()&&!captchaToken)fail("Complete security verification and try again.");
  const { data: verified, error: verifyError } = await supabase.auth.signInWithPassword({ email: user.email!, password: current, options:{captchaToken} });
  if(verifyError?.code==="captcha_failed")fail("Security verification failed. Please try again.");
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
  const memberDiscoverable=formData.get("memberDiscoverable")==="on",acceptsFriendRequests=formData.get("acceptsFriendRequests")==="on";
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect("/login");
  const fail=(message:string):never=>redirect("/profile?error="+encodeURIComponent(message)+"#discovery");
  if(username&&!/^[a-z0-9_]{3,30}$/.test(username)) fail("Username must be 3–30 letters, numbers or underscores.");
  const {data,error}=await supabase.from("profiles").update({username:username||null,email_discoverable:emailDiscoverable,member_discoverable:memberDiscoverable,accepts_friend_requests:acceptsFriendRequests}).eq("id",user.id).select("id").maybeSingle();
  if(error?.code==="23505") fail("That username is already taken.");
  if(error||!data) fail("Unable to save discovery settings.");
  revalidatePath("/","layout");
  redirect("/profile?message=Discovery%20settings%20saved.#discovery");
}


export async function updateRatingSharing(formData: FormData) {
  const visibility=String(formData.get("ratingVisibility")??"");
  const fail=(message:string):never=>redirect("/profile?error="+encodeURIComponent(message)+"#rating-privacy");
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)redirect("/login");
  if(!["private","friends","family","public"].includes(visibility)||formData.get("confirmRatingSharing")!=="yes")fail("Select a rating audience and confirm that it applies to existing and future ratings.");
  const updated_at=new Date().toISOString();
  const updated=await supabase.from("omh_rating_sharing_preferences").update({visibility,updated_at}).eq("user_id",user.id).select("user_id").maybeSingle();
  if(updated.error)fail("Unable to save rating sharing. Your existing preference was not intentionally changed.");
  if(!updated.data){
    const inserted=await supabase.from("omh_rating_sharing_preferences").insert({user_id:user.id,visibility}).select("user_id").single();
    if(inserted.error||!inserted.data)fail("Unable to save rating sharing. Refresh and try again.");
  }
  revalidatePath("/","layout");
  redirect("/profile?message="+encodeURIComponent("Rating sharing saved.")+"#rating-privacy");
}

export async function updateActivitySharing(formData:FormData){
 const enabled=formData.get("enabled");
 const fail=(message:string):never=>redirect("/profile?error="+encodeURIComponent(message)+"#activity-privacy");
 if(enabled!=="yes"&&enabled!=="no")fail("Choose whether to share activity.");
 if(enabled==="yes"&&formData.get("confirm")!=="yes")fail("Confirm your activity sharing choice.");
 const s=await createClient();const {data:{user},error:authError}=await s.auth.getUser();if(authError||!user)redirect("/login?next=%2Fprofile");
 const {data,error}=await s.rpc("omh_activity_preference",{p_enabled:enabled==="yes"});
 if(error||data!==(enabled==="yes"))fail("Unable to save activity sharing. Refresh and try again.");
 revalidatePath("/","layout");
 redirect("/profile?message="+encodeURIComponent(enabled==="yes"?"Activity sharing enabled.":"Activity sharing disabled.")+"#activity-privacy");
}

export async function updateFriendLibrarySharing(formData:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fprofile");
 const {data,error}=await s.from("profiles").update({share_watchlist_with_friends:formData.get("shareWatchlist")==="on",share_collection_with_friends:formData.get("shareCollection")==="on"}).eq("id",user.id).select("id").maybeSingle();
 if(error||!data)redirect("/profile?error=Unable%20to%20save%20library%20privacy.#friend-library-privacy");
 revalidatePath("/","layout");redirect("/profile?message=Library%20privacy%20saved.#friend-library-privacy");
}
