
"use server";

import {after} from "next/server";
import {sendGroupEmails} from "../../lib/group-email";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import {validLensScore,weightedRating} from "../../lib/weighted-rating";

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

    if (!validLensScore(value)) {
      throw new Error(`Invalid rating for ${name}.`);
    }

    return Math.round(value * 100) / 100;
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

  const logViewing=formData.get("log_viewing")==="yes";
  const viewingDate=String(formData.get("viewing_date")??"");
  const viewingId=String(formData.get("viewing_id")??"");
  const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if(logViewing&&(!uuid.test(viewingId)||!/^\d{4}-\d{2}-\d{2}$/.test(viewingDate)||!Number.isFinite(Date.parse(viewingDate))||new Date(viewingDate).toISOString().slice(0,10)!==viewingDate))throw new Error("Choose a valid viewing date.");

  const score=weightedRating({story_score:storyScore,performances_score:performancesScore,direction_visuals_score:directionVisualsScore,dialogue_writing_score:dialogueWritingScore,themes_timelessness_score:themesTimelessnessScore,overall_impression_score:overallImpressionScore});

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

  let diaryStatus="";
  if(logViewing){
    const {error:diaryError}=await supabase.from("omh_diary_entries").upsert({id:viewingId,user_id:user.id,movie_id:movieId,watched_on:viewingDate},{onConflict:"id",ignoreDuplicates:true});
    diaryStatus=diaryError?"&diary=error":"&diary=saved";
    if(diaryError)console.error("Rating saved but diary logging failed",diaryError.code);
    revalidatePath("/my-movie-house/library");
    revalidatePath("/discover");
  }
  revalidatePath("/my-movie-house/ratings");
  revalidatePath("/my-movie-house/rankings");
  after(async()=>{try{await sendGroupEmails(user.id);}catch{console.error("Rating group email processing failed");}});
  revalidatePath(`/movies/${movieId}`);
  revalidatePath("/profile");
  revalidatePath("/movies");
  revalidatePath("/rankings");
  revalidatePath("/rankings/people");
  revalidatePath("/compare");
  revalidatePath("/my-movie-house");
  revalidatePath("/");

  redirect(`/movies/${movieId}?rating=saved${diaryStatus}${formData.get("from")==="timeline"?"&from=timeline":""}#rating-saved`);
}
