import {createClient,getRenderUser} from "./supabase/server";
import type {Movie} from "../MovieCollection";
export type LibraryMovie=Movie & {created_at?:string;communityScore:number|null;communityCount:number};
export async function loadLibrary(includeCommunityScores=true){
 const s=await createClient();
 // Independent reads run together; preserve the current member's RLS context.
 const [scores,records]=await Promise.all([
  includeCommunityScores?(async()=>{
   const result=new Map<string,{average:number;count:number}>();
   for(let offset=0;;offset+=500){const {data,error}=await s.from("omh_community_rating_summary").select("movie_id,average,rating_count").order("movie_id").range(offset,offset+499);if(error)throw error;for(const r of data??[])if(Number(r.rating_count)>=3&&r.average!=null)result.set(r.movie_id,{average:Number(r.average),count:Number(r.rating_count)});if((data??[]).length<500)break;}
   return result;
  })():Promise.resolve(new Map<string,{average:number;count:number}>()),
  (async()=>{
   const result:Omit<LibraryMovie,"communityScore"|"communityCount">[]=[];
   for(let offset=0;;offset+=500){const {data,error}=await s.from("movies").select("id,title,release_year,poster_url,genre_1,genre_2,imdb_rating,runtime_minutes,created_at").order("id").range(offset,offset+499);if(error)throw error;result.push(...(data??[]));if((data??[]).length<500)break;}
   return result;
  })()
 ]);
 const movies:LibraryMovie[]=records.map(m=>{const r=scores.get(m.id);return {...m,communityScore:r?.average??null,communityCount:r?.count??0};});
 return movies;
}
export function topCommunity(movies:LibraryMovie[],limit=100){return movies.filter(m=>m.communityScore!==null&&m.communityCount>=3).sort((a,b)=>b.communityScore!-a.communityScore!||b.communityCount-a.communityCount||a.title.localeCompare(b.title)||a.id.localeCompare(b.id)).slice(0,limit);}
export async function loadOwnRatings(){const s=await createClient();const {data:{user}}=await getRenderUser();const ratings:Record<string,number>={};const again:Record<string,boolean>={};if(user)for(let offset=0;;offset+=500){const {data,error}=await s.from("ratings").select("movie_id,score,would_watch_again").eq("user_id",user.id).order("movie_id").range(offset,offset+499);if(error)throw error;for(const r of data??[]){if(r.score!=null&&Number.isFinite(Number(r.score)))ratings[r.movie_id]=Number(r.score);again[r.movie_id]=r.would_watch_again===true;}if((data??[]).length<500)break;}return {user,ratings,again};}
