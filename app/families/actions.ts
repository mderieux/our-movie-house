"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
