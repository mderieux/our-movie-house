
"use server";

import {after} from "next/server";
import {sendGroupEmails} from "../../lib/group-email";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";

export async function saveRating(formData: FormData): Promise<void> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const movieId = String(formData.get("movieId") ?? "");

  if (!movieId) {
    throw new Error("Movie ID is required.");
  }

  function readScore(name: string): number {
    const value = Number(formData.get(name));

    if (!Number.isFinite(value) || value < 1 || value > 10) {
      throw new Error(`Invalid rating for ${name}.`);
    }

    return value;
  }

  const storyScore = readScore("story_score");
  const performancesScore = readScore("performances_score");
  const directionVisualsScore = readScore("direction_visuals_score");
  const dialogueWritingScore = readScore("dialogue_writing_score");
  const themesTimelessnessScore = readScore("themes_timelessness_score");
  const overallImpressionScore = readScore("overall_impression_score");

  const watchAgain = formData.get("would_watch_again");

  if (watchAgain !== "yes" && watchAgain !== "no") {
    throw new Error("Please indicate whether you would watch this movie again.");
  }

  const score = Number(
    (
      storyScore * 0.25 +
      performancesScore * 0.25 +
      directionVisualsScore * 0.20 +
      dialogueWritingScore * 0.15 +
      themesTimelessnessScore * 0.10 +
      overallImpressionScore * 0.05
    ).toFixed(3)
  );

  const { error } = await supabase
    .from("ratings")
    .upsert(
      {
        movie_id: movieId,
        user_id: user.id,
        story_score: storyScore,
        performances_score: performancesScore,
        direction_visuals_score: directionVisualsScore,
        dialogue_writing_score: dialogueWritingScore,
        themes_timelessness_score: themesTimelessnessScore,
        overall_impression_score: overallImpressionScore,
        would_watch_again: watchAgain === "yes",
        score: score,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "movie_id,user_id",
      }
    );

  if (error) {
    console.error("Rating submission failed:", error);
    throw new Error("Unable to save your rating. Please try again.");
  }

  after(async()=>{try{await sendGroupEmails(user.id);}catch{console.error("Rating group email processing failed");}});
  revalidatePath(`/movies/${movieId}`);
  revalidatePath("/profile");
  revalidatePath("/movies");
  revalidatePath("/rankings");
  revalidatePath("/rankings/people");
  revalidatePath("/compare");
  revalidatePath("/my-movie-house");
  revalidatePath("/");

  redirect(`/movies/${movieId}?rating=saved${formData.get("from")==="timeline"?"&from=timeline":""}#rating-saved`);
}
