import {publicMetadata} from "../lib/seo";
export const metadata=publicMetadata("Pick My Movie","Discover a random film using genre, decade and running-time filters.","/random");
import Link from "next/link";
import {createClient} from "../lib/supabase/server";
import RandomPicker from "./picker";
export type PickerFilm={id:string;title:string;release_year:number|null;runtime_minutes:number|null;genre_1:string|null;genre_2:string|null;poster_url:string|null};
export default async function RandomMovie({searchParams}:{searchParams:Promise<{source?:string}>}){
 const p=await searchParams;
 const s=await createClient();const {data:{user}}=await s.auth.getUser();
 const films:PickerFilm[]=[];const watched:string[]=[];let failed=false,watchlistFailed=false;
 for(let offset=0;;offset+=500){const {data,error}=await s.from("movies").select("id,title,release_year,runtime_minutes,genre_1,genre_2,poster_url").order("id").range(offset,offset+499);if(error){failed=true;break;}films.push(...(data??[]));if((data??[]).length<500)break;}
 if(user)for(let offset=0;;offset+=500){const {data,error}=await s.from("watchlist_items").select("movie_id").eq("user_id",user.id).order("id").range(offset,offset+499);if(error){watchlistFailed=true;break;}watched.push(...(data??[]).map(r=>r.movie_id));if((data??[]).length<500)break;}
 return <main className="section"><div className="container"><Link href="/" className="back-link">← Home</Link><div className="eyebrow">Discover something unexpected</div><h1 className="omh-page-title">Pick My Movie</h1><p className="account-intro">Let chance choose a film from the catalog or your personal watchlist. Filter by genre, decade or running time before drawing a title.</p>{failed?<p role="alert">Film catalog unavailable.</p>:<>{watchlistFailed&&<p role="alert">Your watchlist could not be loaded; the catalog remains available.</p>}<RandomPicker films={films} watchlist={watchlistFailed?[]:watched} canUseWatchlist={Boolean(user)&&!watchlistFailed} initialSource={p.source==="watchlist"&&user&&!watchlistFailed?"watchlist":"all"}/>{!user&&<p><Link href="/login">Sign in</Link> to choose from your watchlist.</p>}</>}</div></main>;
}
