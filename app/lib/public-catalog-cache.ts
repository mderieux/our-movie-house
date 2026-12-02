import "server-only";
import {unstable_cache} from "next/cache";
import {createClient} from "@supabase/supabase-js";

// An anonymous client, never a member session or service-role key.
function publicClient(){
 return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}
async function readPublicMovies() {
  const s = publicClient();
  const movies = [];
  for(let offset=0;;offset+=500){
    const {data,error}=await s.from("movies").select("id,title,release_year,poster_url,genre_1,genre_2,imdb_rating,runtime_minutes,created_at").order("release_year",{ascending:false}).order("id").range(offset,offset+499);
    if(error)throw error;
    movies.push(...(data??[]));
    if((data??[]).length<500)break;
  }
  return movies;
}


// Only public catalog metadata; never ratings or ownership.
export const getCachedPublicMovies=unstable_cache(readPublicMovies,["omh-public-catalog-v1"],{revalidate:300,tags:["omh-public-catalog"]});
