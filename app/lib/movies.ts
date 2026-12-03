import { supabase } from "./supabase";

// Retrieve the complete movie collection.
export async function getMovies() {
  const movies = [];
  for(let offset=0;;offset+=500){
    const {data,error}=await supabase.from("movies").select("id,title,release_year,poster_url,genre_1,genre_2,imdb_rating,runtime_minutes").order("release_year",{ascending:false}).order("id").range(offset,offset+499);
    if(error)throw error;
    movies.push(...(data??[]));
    if((data??[]).length<500)break;
  }
  return movies;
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
      "credit_type, role_importance, character_name, people!movie_cast_person_id_fkey(id, name, birth_year, death_year, biography, photo_url)"
    )
    .eq("movie_id", movieId)
    .order("credit_type", { ascending: true });

  if (error) {
    console.error("Error fetching movie cast:", error.message);
    throw error;
  }

  return data;
}

// Public aggregate only; individual ratings are protected by profile privacy.
export async function getMovieRatingSummary(movieId: string) {
  const { data, error } = await supabase.from("omh_community_rating_summary")
    .select("average,rating_count").eq("movie_id",movieId).maybeSingle();
  if (error) {
    console.error("Error fetching community rating:",error.message);
    return {average:null,count:0,failed:true};
  }
  const average=data?.average == null ? null : Number(data.average);
  const count=Number(data?.rating_count ?? 0);
  return count>=3 && average!==null && Number.isFinite(average) ? {average,count,failed:false} : {average:null,count:0,failed:false};
}
