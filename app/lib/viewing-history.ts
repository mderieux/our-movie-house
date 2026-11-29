import {createClient} from "./supabase/server";
export type ViewingFilm={id:string;title:string;release_year:number|null;runtime_minutes:number|null;genre_1:string|null;genre_2:string|null;poster_url:string|null};
export type Viewing={id:string;movie_id:string;watched_on:string;movie:ViewingFilm|null};
export function viewingYear(raw?:string){const current=Number(new Intl.DateTimeFormat("en-US",{year:"numeric",timeZone:"America/New_York"}).format(new Date()));const n=Number(raw);return Number.isInteger(n)&&n>=1900&&n<=current?n:current;}
export async function loadViewings(year:number){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)throw Error("Sign in required");
 const rows:Viewing[]=[];
 for(let offset=0;;offset+=500){
 const {data,error}=await s.from("omh_diary_entries").select("id,movie_id,watched_on,movie:movies!omh_diary_entries_movie_id_fkey(id,title,release_year,runtime_minutes,genre_1,genre_2,poster_url)").eq("user_id",user.id).gte("watched_on",year+"-01-01").lt("watched_on",(year+1)+"-01-01").order("watched_on").order("id").range(offset,offset+499);
 if(error)throw error;for(const r of data??[])rows.push({id:r.id,movie_id:r.movie_id,watched_on:r.watched_on,movie:(Array.isArray(r.movie)?r.movie[0]:r.movie) as ViewingFilm|null});if((data??[]).length<500)break;
 }
 return rows;
}
export function summarizeViewings(rows:Viewing[]){
 const unique=new Map<string,ViewingFilm>();const ids=new Set<string>();const decades=new Set<number>();const genres=new Set<string>();const genreCounts=new Map<string,number>();const movieCounts=new Map<string,number>();const months=Array.from({length:12},()=>0);let minutes=0,known=0;
 for(const r of rows){ids.add(r.movie_id);movieCounts.set(r.movie_id,(movieCounts.get(r.movie_id)??0)+1);const month=Number(r.watched_on.slice(5,7));if(month>=1&&month<=12)months[month-1]++;const m=r.movie;if(!m)continue;unique.set(m.id,m);if(m.release_year!=null)decades.add(Math.floor(m.release_year/10)*10);for(const g of new Set([m.genre_1,m.genre_2]))if(g){genres.add(g);genreCounts.set(g,(genreCounts.get(g)??0)+1);}if(m.runtime_minutes!=null&&m.runtime_minutes>0){minutes+=m.runtime_minutes;known++;}}
 return {unique,uniqueCount:ids.size,decades,genres,genreCounts,movieCounts,months,minutes,known,rewatches:rows.length-ids.size};
}
