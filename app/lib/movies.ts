import { supabase } from "./supabase";

// Retrieve the complete movie collection.
export async function getMovies() {
  const { data, error } = await supabase
    .from("movies")
    .select("*")
    .order("release_year", { ascending: false });

  if (error) {
    console.error("Error fetching movies:", error.message);
    throw error;
  }

  return data;
}

// Retrieve one movie using its internal UUID.
export async function getMovieById(id: string) {
  const { data, error } = await supabase
    .from("movies")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("Error fetching movie:", error.message);
    throw error;
  }

  return data;
}

// Retrieve the cast and crew, including each person's public profile.
export async function getMovieCast(movieId: string) {
  const { data, error } = await supabase
    .from("movie_cast")
    .select(
      "credit_type, role_importance, character_name, people!movie_cast_person_id_fkey(name, birth_year, death_year, biography, photo_url)"
    )
    .eq("movie_id", movieId)
    .order("credit_type", { ascending: true });

  if (error) {
    console.error("Error fetching movie cast:", error.message);
    throw error;
  }

  return data;
}

// Calculate a public average from the individual ratings.
export async function getMovieRatingSummary(movieId: string) {
  const { data, error } = await supabase
    .from("ratings")
    .select("score")
    .eq("movie_id", movieId);

  if (error) {
    console.error("Error fetching movie ratings:", error.message);
    throw error;
  }

  const scores = (data ?? []).map((rating) => Number(rating.score));
  const average =
    scores.length > 0
      ? scores.reduce((total, score) => total + score, 0) / scores.length
      : null;

  return {
    average: average === null ? null : Math.round(average * 100) / 100,
    count: scores.length,
  };
}
