"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}
function notice(message: string, error = false): never {
  redirect("/recommendations?" + (error ? "error=" : "message=") + encodeURIComponent(message));
}
export async function recommendMovie(formData: FormData) {
  const movieId = String(formData.get("movieId") ?? "");
  const recipientId = String(formData.get("recipientId") ?? "");
  const message = String(formData.get("message") ?? "").trim();
  if (!uuid.test(movieId) || !uuid.test(recipientId) || message.length > 500) notice("Invalid recommendation.", true);
  const { supabase, user } = await requireUser();
  if (recipientId === user.id) notice("Choose a friend, not yourself.", true);
  const { error } = await supabase.from("movie_recommendations").insert({
    sender_id: user.id, recipient_id: recipientId, movie_id: movieId, message: message || null
  });
  if (error) notice(error.code === "23505" ? "You already recommended this movie to that friend." : "Unable to send. Make sure this member is still your friend.", true);
  revalidatePath("/recommendations");
  notice("Movie recommendation sent!");
}
export async function saveRecommendedMovie(formData: FormData) {
  const id = String(formData.get("recommendationId") ?? "");
  if (!uuid.test(id)) notice("Invalid recommendation.", true);
  const { supabase, user } = await requireUser();
  const { data, error } = await supabase.from("movie_recommendations").select("movie_id").eq("id", id).eq("recipient_id", user.id).maybeSingle();
  if (error || !data) notice("Recommendation not found.", true);
  const { error: saveError } = await supabase.from("watchlist_items").insert({ user_id: user.id, movie_id: data.movie_id });
  if (saveError && saveError.code !== "23505") notice("Unable to save this movie.", true);
  revalidatePath("/watchlist");
  revalidatePath("/profile");
  revalidatePath("/movies/" + data.movie_id);
  revalidatePath("/recommendations");
  notice("Movie saved to your watchlist.");
}
