import Link from "next/link";
import { createClient } from "../lib/supabase/server";
import TriviaGame from "./TriviaGame";
import type {TriviaMovie,TriviaCredit} from "./questions";

export default async function TriviaPage(){
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  const movies:TriviaMovie[]=[];
  const credits:TriviaCredit[]=[];
  const ratedIds:string[]=[];
  let failed=false,ratingError=false;
  for(let offset=0;;offset+=500){
    const {data,error}=await supabase.from("movies").select("id,movie_id,title,release_year,production_studio").order("id").range(offset,offset+499);
    if(error){failed=true;break;}
    movies.push(...((data??[]) as TriviaMovie[]));
    if(!data||data.length<500)break;
  }
  for(let offset=0;!failed;offset+=500){
    const {data,error}=await supabase.from("movie_cast").select("id,movie_id,credit_type,character_name,person:people!movie_cast_person_id_fkey(name)").order("id").range(offset,offset+499);
    if(error){failed=true;break;}
    for(const r of data??[]){
      const person=Array.isArray(r.person)?r.person[0]:r.person;
      if(person?.name)credits.push({movie_id:r.movie_id,credit_type:r.credit_type,character_name:r.character_name,name:person.name});
    }
    if(!data||data.length<500)break;
  }
  if(user)for(let offset=0;;offset+=500){
    const {data,error}=await supabase.from("ratings").select("movie_id").eq("user_id",user.id).order("movie_id").range(offset,offset+499);
    if(error){ratingError=true;break;}
    ratedIds.push(...(data??[]).map(r=>r.movie_id));
    if(!data||data.length<500)break;
  }
  return <main className="account-page"><div className="account-shell">
    <Link href="/" className="back-link">← Back to Our Movie House</Link>
    <div className="eyebrow">Game night at Our Movie House</div>
    <h1>Trivia Battle</h1>
    <p className="account-intro">Gather your family and friends, choose your teams, and see who knows the most about the movies.</p>
    {failed?<p role="alert" className="account-alert account-error">The trivia collection could not be loaded. Please refresh.</p>:<TriviaGame movies={movies} credits={credits} ratedIds={ratingError?[]:ratedIds} isSignedIn={Boolean(user)} ratingError={ratingError}/>}
  </div></main>;
}
