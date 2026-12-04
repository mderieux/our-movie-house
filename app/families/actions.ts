"use server";

import {after} from "next/server";
import {sendDirectEmails} from "../lib/direct-email";
import {sendGroupEmails} from "../lib/group-email";
function deliverGroupActivity(actor:string){after(async()=>{try{await sendGroupEmails(actor);}catch{console.error("Group activity email processing failed");}});}
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getSiteOrigin() {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "https";
  return host ? `${protocol}://${host}` : "https://our-movie-house.vercel.app";
}

export async function createFamilyGroup(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const visibility = String(formData.get("visibility") ?? "private");

  if (!name || name.length > 80 || !["private", "public"].includes(visibility)) {
    redirect("/families?error=Enter%20a%20valid%20group%20name%20and%20visibility.");
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: group, error } = await supabase
    .from("family_groups")
    .insert({ name, visibility, created_by: user.id })
    .select("id")
    .single();

  if (error || !group) {
    redirect(`/families?error=${encodeURIComponent(error?.message ?? "Could not create the group.")}`);
  }

  const { error: membershipError } = await supabase
    .from("family_group_members")
    .insert({ group_id: group.id, user_id: user.id, role: "owner" });

  if (membershipError) {
    redirect(`/families?error=${encodeURIComponent("The group was created, but its owner membership could not be added. Please contact support.")}`);
  }

  revalidatePath("/families");
  redirect(`/families/${group.id}`);
}

export async function joinPublicFamilyGroup(formData: FormData) {
  const groupId = String(formData.get("groupId") ?? "");
  if (!UUID_PATTERN.test(groupId)) redirect("/families?error=Invalid%20group.");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("family_group_members")
    .insert({ group_id: groupId, user_id: user.id, role: "member" });

  if (error && error.code !== "23505") {
    redirect(`/families?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/families");
  deliverGroupActivity(user.id);
  redirect(`/families/${groupId}`);
}

export async function createFamilyInvitation(formData: FormData) {
  const groupId = String(formData.get("groupId") ?? "");
  const invitedEmail = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!UUID_PATTERN.test(groupId)) redirect("/families?error=Invalid%20group.");
  if (invitedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invitedEmail)) {
    redirect(`/families/${groupId}?error=Enter%20a%20valid%20email%20address.`);
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: token, error } = await supabase.rpc("create_family_group_invitation", {
    p_group_id: groupId,
    p_invited_email: invitedEmail,
  });

  if (error || !token) {
    redirect(`/families/${groupId}?error=${encodeURIComponent(error?.message ?? "Could not create the invitation.")}`);
  }

  const origin = await getSiteOrigin();
  const inviteUrl = `${origin}/families/accept?token=${token}`;
  revalidatePath(`/families/${groupId}`);
  redirect(`/families/${groupId}?inviteUrl=${encodeURIComponent(inviteUrl)}`);
}

export async function revokeFamilyInvitation(formData: FormData) {
  const groupId = String(formData.get("groupId") ?? "");
  const invitationId = String(formData.get("invitationId") ?? "");
  if (!UUID_PATTERN.test(groupId) || !UUID_PATTERN.test(invitationId)) {
    redirect("/families?error=Invalid%20invitation.");
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("family_group_invitations")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", invitationId)
    .eq("group_id", groupId)
    .is("accepted_at", null)
    .is("revoked_at", null);

  if (error) redirect(`/families/${groupId}?error=${encodeURIComponent(error.message)}`);

  revalidatePath(`/families/${groupId}`);
  redirect(`/families/${groupId}?message=Invitation%20revoked.`);
}

export async function acceptFamilyInvitation(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  if (!/^[a-f0-9]{128}$/i.test(token)) redirect("/families?error=That%20invitation%20link%20is%20invalid.");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/families/accept?token=${token}`)}`);

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const { data: groupId, error } = await supabase.rpc("accept_family_group_invitation", {
    p_token_hash: tokenHash,
  });

  if (error || !groupId) {
    redirect(`/families/accept?token=${token}&error=${encodeURIComponent(error?.message ?? "This invitation could not be accepted.")}`);
  }

  revalidatePath("/families");
  deliverGroupActivity(user.id);
  redirect(`/families/${groupId}?message=You%20joined%20the%20family%20group.`);
}

export async function addToFamilyWatchlist(formData: FormData) {
  const groupId = String(formData.get("groupId") ?? "");
  const movieId = String(formData.get("movieId") ?? "");
  if (!UUID_PATTERN.test(groupId) || !UUID_PATTERN.test(movieId)) {
    redirect("/families?error=That%20movie%20could%20not%20be%20added.");
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase.from("family_group_watchlist_items").insert({
    group_id: groupId,
    movie_id: movieId,
    added_by: user.id,
  });

  if (error && error.code !== "23505") {
    redirect(`/movies/${movieId}?familyError=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/families");
  revalidatePath(`/families/${groupId}`);
  if(!error)deliverGroupActivity(user.id);
  revalidatePath(`/movies/${movieId}`);
}

export async function removeFromFamilyWatchlist(formData: FormData) {
  const groupId = String(formData.get("groupId") ?? "");
  const movieId = String(formData.get("movieId") ?? "");
  if (!UUID_PATTERN.test(groupId) || !UUID_PATTERN.test(movieId)) {
    redirect("/families?error=That%20movie%20could%20not%20be%20removed.");
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("family_group_watchlist_items")
    .delete()
    .eq("group_id", groupId)
    .eq("movie_id", movieId);

  if (error) {
    redirect(`/families/${groupId}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/families");
  revalidatePath(`/families/${groupId}`);
  revalidatePath(`/movies/${movieId}`);
}

export async function sendDirectFamilyInvitation(form:FormData){
 const groupId=String(form.get("groupId")??""),email=String(form.get("email")??"").trim().toLowerCase();
 if(!UUID_PATTERN.test(groupId))redirect("/families?error=Invalid%20group.");
 const back="/families/"+groupId;
 if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))redirect(back+"?error=Enter%20a%20valid%20email%20address.");
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");
 const {data:invitationId,error}=await s.rpc("omh_send_family_invite",{g:groupId,email});
 if(error)redirect(back+"?error="+encodeURIComponent(error.message));
 if(typeof invitationId==="string"&&UUID_PATTERN.test(invitationId))after(async()=>{try{await sendDirectEmails({source:invitationId,kind:"family_invitation"});}catch{console.error("Family invitation email processing failed");}});
 revalidatePath("/","layout");redirect(back+"?message="+encodeURIComponent("Invitation sent to their Our Movie House notifications. Email delivery follows their preferences."));
}
export async function respondDirectFamilyInvitation(form:FormData){
 const id=String(form.get("invite")??""),response=String(form.get("response")??"");
 const back=form.get("from")==="notifications"?"/notifications":"/families";
 if(!UUID_PATTERN.test(id)||!["accept","decline"].includes(response))redirect(back+"?error=Invalid%20invitation.");
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");
 const {data,error}=await s.rpc("omh_respond_family_invite",{invite:id,response});
 if(error||typeof data!=="string"||!UUID_PATTERN.test(data))redirect(back+"?error=Invitation%20unavailable%20or%20expired.");
 revalidatePath("/","layout");
 if(response==="accept")deliverGroupActivity(user.id);
 redirect(response==="accept"?"/families/"+data+"?message=You%20joined%20the%20family%20group.":back+"?message=Invitation%20declined.");
}
export async function changeFamilyMemberRole(form:FormData){
 const g=String(form.get("groupId")??""),f=String(form.get("memberId")??""),operation=String(form.get("role")??"");
 if(!UUID_PATTERN.test(g)||!UUID_PATTERN.test(f)||!["admin","member"].includes(operation)||form.get("confirm")!=="yes")redirect("/families?error=Invalid%20role%20change.");
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");
 const {error}=await s.rpc("omh_manage_family_member",{g,f,operation});
 revalidatePath("/families/"+g);redirect("/families/"+g+(error?"?error=Only%20the%20owner%20can%20change%20member%20roles.":"?message=Member%20role%20updated."));
}
export async function deleteFamilyGroup(form:FormData){
 const g=String(form.get("groupId")??""),confirmation=String(form.get("confirmation")??"");
 if(!UUID_PATTERN.test(g)||form.get("confirm")!=="yes")redirect("/families?error=Invalid%20deletion%20request.");
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");
 const {error}=await s.rpc("omh_delete_family_group",{g,confirmation});
 if(error)redirect("/families/"+g+"?error="+encodeURIComponent("Group deletion rejected. Check your ownership and exact group name."));
 revalidatePath("/","layout");redirect("/families?message=Family%20group%20deleted.%20Personal%20ratings%20preserved.");
}
