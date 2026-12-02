import Link from "next/link";
import { createClient } from "../lib/supabase/server";
import TriviaGame from "./TriviaGame";
import type {TriviaMovie,TriviaCredit,CuratedQuestion} from "./questions";

export default async function TriviaPage(){
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  const movies:TriviaMovie[]=[];
  const credits:TriviaCredit[]=[];
  const curated:CuratedQuestion[]=[];
  let curatedError=false;
  for(let offset=0;;offset+=500){const {data,error}=await supabase.from('omh_film_trivia').select('id,movie_id,category,prompt,answer,distractors,explanation,difficulty,source_url').order('id').range(offset,offset+499);if(error){curatedError=true;curated.length=0;break;}curated.push(...((data??[]) as CuratedQuestion[]));if(!data||data.length<500)break;}
  const ratedIds:string[]=[];
  const familyPools:{id:string;name:string;movieIds:string[]}[]=[];
  let failed=false,ratingError=false;
  for(let offset=0;;offset+=500){
    const {data,error}=await supabase.from("movies").select("id,movie_id,title,release_year,production_studio,poster_url,genre_1,genre_2").order("id").range(offset,offset+499);
    if(error){failed=true;break;}
    movies.push(...((data??[]) as TriviaMovie[]));
    if(!data||data.length<500)break;
  }
  for(let offset=0;!failed;offset+=500){
    const {data,error}=await supabase.from("movie_cast").select("id,movie_id,credit_type,character_name,person:people!movie_cast_person_id_fkey(name,photo_url)").order("id").range(offset,offset+499);
    if(error){failed=true;break;}
    for(const r of data??[]){
      const person=Array.isArray(r.person)?r.person[0]:r.person;
      if(person?.name)credits.push({movie_id:r.movie_id,credit_type:r.credit_type,character_name:r.character_name,name:person.name,photo_url:person.photo_url??null});
    }
    if(!data||data.length<500)break;
  }
  if(user)for(let offset=0;;offset+=500){
    const {data,error}=await supabase.from("ratings").select("movie_id").eq("user_id",user.id).order("movie_id").range(offset,offset+499);
    if(error){ratingError=true;break;}
    ratedIds.push(...(data??[]).map(r=>r.movie_id));
    if(!data||data.length<500)break;
  }
  if(user){
    const {data:memberships}=await supabase.from("family_group_members").select("group_id").eq("user_id",user.id);
    for(const membership of memberships??[]){
      const {data:group}=await supabase.from("family_groups").select("id,name").eq("id",membership.group_id).maybeSingle();
      if(!group)continue;
      const ids:string[]=[];
      let valid=true;
      for(let offset=0;;offset+=500){
        const {data,error}=await supabase.from("family_group_watchlist_items").select("id,movie_id").eq("group_id",group.id).order("id").range(offset,offset+499);
        if(error){valid=false;break;}
        ids.push(...(data??[]).map(r=>r.movie_id));
        if(!data||data.length<500)break;
      }
      if(valid)familyPools.push({id:group.id,name:group.name,movieIds:[...new Set(ids)]});
    }
  }
  return <main className="account-page"><div className="account-shell">
    <Link href="/" className="back-link">← Back to Our Movie House</Link>
    <div className="eyebrow">Game night at Our Movie House</div>
    <h1>Trivia Battle</h1><p><Link href="/trivia/awards">Play Awards Trivia</Link></p>
    <p className="account-intro">Gather your family and friends, choose your teams, and see who knows the most about the movies.</p>
    {failed?<p role="alert" className="account-alert account-error">The trivia collection could not be loaded. Please refresh.</p>:<TriviaGame movies={movies} credits={credits} curated={curated} curatedError={curatedError} ratedIds={ratingError?[]:ratedIds} isSignedIn={Boolean(user)} ratingError={ratingError} familyPools={familyPools} storageKey={user?.id??"guest"}/>}
  </div></main>;
}
