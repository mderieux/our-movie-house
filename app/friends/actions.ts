"use server";
import {after} from "next/server";
import {sendDirectEmails} from "../lib/direct-email";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}
export async function sendFriendRequest(formData: FormData) {
  const targetUserId = String(formData.get("userId") ?? "");
  if (!UUID_PATTERN.test(targetUserId)) redirect("/friends?error=That%20member%20could%20not%20be%20found.");
  const { supabase, user } = await requireUser();
  if (targetUserId === user.id) redirect("/friends?error=You%20cannot%20add%20yourself.");
  const { data: existingFriendships } = await supabase.from("friendships").select("user_low_id, user_high_id").or(`user_low_id.eq.${user.id},user_high_id.eq.${user.id}`);
  const alreadyFriends = (existingFriendships ?? []).some((friend: any) => friend.user_low_id === targetUserId || friend.user_high_id === targetUserId);
  if (alreadyFriends) redirect("/friends?message=You%20are%20already%20friends.");
  const { data: incoming } = await supabase.from("friend_requests").select("id").eq("from_user_id", targetUserId).eq("to_user_id", user.id).eq("status", "pending").maybeSingle();
  if (incoming) redirect("/friends?message=This%20member%20has%20already%20sent%20you%20a%20request.%20Accept%20it%20below.");
  const {data:request,error} = await supabase.from("friend_requests").insert({ from_user_id: user.id, to_user_id: targetUserId, status: "pending" }).select("id").single();
  if (error) redirect(`/friends?error=${encodeURIComponent(error.code === "23505" ? "A friend request is already pending between these members." : error.code==="42501"?"This member is not accepting new friend requests.":"Unable to send the request.")}`);
  revalidatePath("/friends");
  if(request?.id)after(async()=>{try{await sendDirectEmails({source:request.id,kind:"friend_request"});}catch{console.error("Friend request email processing failed");}});
  redirect("/friends?message=Friend%20request%20sent.");
}
export async function respondToFriendRequest(formData: FormData) {
  const requestId = String(formData.get("requestId") ?? "");
  const response = String(formData.get("response") ?? "");
  if (!UUID_PATTERN.test(requestId) || !["accepted", "declined"].includes(response)) redirect("/friends?error=Invalid%20friend%20request.");
  const { supabase, user } = await requireUser();
  const { data, error } = await supabase.from("friend_requests").update({ status: response, responded_at: new Date().toISOString() }).eq("id", requestId).eq("to_user_id", user.id).eq("status", "pending").select("id").maybeSingle();
  if (error || !data) redirect(`/friends?error=${encodeURIComponent(error?.message ?? "That request is no longer pending.")}`);
  revalidatePath("/friends");
  redirect(response === "accepted" ? "/friends?message=Friend%20request%20accepted." : "/friends?message=Friend%20request%20declined.");
}
export async function removeFriendship(formData: FormData) {
  if(formData.get("confirm")!=="yes")redirect("/friends?error=Confirm%20friendship%20removal.");
  const friendshipId = String(formData.get("friendshipId") ?? "");
  if (!UUID_PATTERN.test(friendshipId)) redirect("/friends?error=Invalid%20friendship.");
  const { supabase } = await requireUser();
  const { error } = await supabase.from("friendships").delete().eq("id", friendshipId);
  if (error) redirect(`/friends?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/friends");
  redirect("/friends?message=Friendship%20removed.");
}
export async function cancelFriendRequest(formData:FormData){
 const id=String(formData.get("requestId")??"");if(!UUID_PATTERN.test(id))redirect("/friends?error=Invalid%20friend%20request.");
 const {supabase,user}=await requireUser();
 const {data,error}=await supabase.from("friend_requests").delete().eq("id",id).eq("from_user_id",user.id).eq("status","pending").select("id").maybeSingle();
 if(error||!data)redirect("/friends?error=That%20request%20is%20no%20longer%20pending.");
 revalidatePath("/friends");redirect("/friends?message=Friend%20request%20cancelled.");
}
