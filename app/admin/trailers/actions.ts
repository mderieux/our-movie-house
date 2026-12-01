"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../access";
import {movieTmdb,trailerCandidates} from "../../lib/tmdb";
import {uuidPattern} from "../../lib/seo";
export async function saveTrailer(form:FormData){
 const {supabase}=await requireCatalogAdmin();
 const id=String(form.get("movie")??""),key=String(form.get("key")??""),mode=String(form.get("mode")??"");
 if(!uuidPattern.test(id)||form.get("confirm")!=="yes"||!/^[A-Za-z0-9_-]{11}$/.test(key)||!["tmdb","manual"].includes(mode))redirect("/admin");
 const back="/admin/trailers?movie="+id;
 const {data:movie,error:lookupError}=await supabase.from("movies").select("id,tmdb_id,trailer_url").eq("id",id).maybeSingle();
 if(lookupError||!movie||movie.trailer_url?.trim())redirect(back+"&error=1");
 let tmdb:number|null=null;
 if(mode==="tmdb"){
  if(!movie.tmdb_id)redirect(back+"&error=1");
  tmdb=movie.tmdb_id;
  let candidates:ReturnType<typeof trailerCandidates>;
  try{candidates=trailerCandidates(await movieTmdb(movie.tmdb_id));}catch{redirect(back+"&error=1");}
  if(!candidates.some(v=>v.key===key))redirect(back+"&error=1");
 }
 const {error}=await supabase.rpc("omh_admin_save_movie_trailer",{p_movie:id,p_key:key,p_tmdb:tmdb});
 if(error)redirect(back+"&error=1");
 revalidatePath("/movies/"+id);revalidatePath("/admin/movies/"+id);
 redirect(back+"&saved=1");
}
