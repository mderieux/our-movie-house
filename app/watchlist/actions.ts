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

// Inline member action: report confirmation only after the database responds.
export async function setWatchlistMembership(movieId:string, saved:boolean):Promise<{ok:boolean;message:string}>{
  if(!UUID_PATTERN.test(movieId)||typeof saved!=="boolean")return {ok:false,message:"Invalid movie selection."};
  const supabase=await createClient();
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user)return {ok:false,message:"Please sign in again."};
  const {error}=saved
    ? await supabase.from("watchlist_items").insert({user_id:user.id,movie_id:movieId})
    : await supabase.from("watchlist_items").delete().eq("user_id",user.id).eq("movie_id",movieId);
  if(error&&!(saved&&error.code==="23505"))return {ok:false,message:"Unable to update your watchlist. Please try again."};
  revalidatePath("/watchlist");
  revalidatePath("/movies/"+movieId);
  revalidatePath("/");
  revalidatePath("/my-movie-house");
  return {ok:true,message:saved?"Added to your watchlist.":"Removed from your watchlist."};
}
