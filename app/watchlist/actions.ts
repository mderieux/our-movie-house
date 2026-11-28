"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function addToWatchlist(formData: FormData) {
  const movieId = String(formData.get("movieId") ?? "");

  if (!UUID_PATTERN.test(movieId)) {
    redirect("/watchlist?error=That%20movie%20could%20not%20be%20added.");
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { error } = await supabase
    .from("watchlist_items")
    .insert({ user_id: user.id, movie_id: movieId });

  // A duplicate means the movie is already saved, which is a successful outcome.
  if (error && error.code !== "23505") {
    redirect(`/movies/${movieId}?watchlistError=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/watchlist");
  revalidatePath(`/movies/${movieId}`);
}

export async function removeFromWatchlist(formData: FormData) {
  const movieId = String(formData.get("movieId") ?? "");

  if (!UUID_PATTERN.test(movieId)) {
    redirect("/watchlist?error=That%20movie%20could%20not%20be%20removed.");
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { error } = await supabase
    .from("watchlist_items")
    .delete()
    .eq("user_id", user.id)
    .eq("movie_id", movieId);

  if (error) {
    redirect(`/watchlist?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/watchlist");
  revalidatePath(`/movies/${movieId}`);
}
