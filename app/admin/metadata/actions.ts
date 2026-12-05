"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../access";
import {movieTmdb,tmdbPublicReady} from "../../lib/tmdb";
// Permanent imports are intentionally disabled until provenance, refresh and deletion controls are reviewed.
export async function importMetadata(_form:FormData){
 await requireCatalogAdmin();
 redirect("/admin/metadata?error=import-disabled");
}

export async function linkExistingTmdb(form:FormData){
 const {supabase}=await requireCatalogAdmin();
 const id=Number(form.get("id")),movieId=String(form.get("movieId")??"");
 const back="/admin/metadata?id="+id;
 if(!tmdbPublicReady()||form.get("confirm")!=="yes"||!Number.isSafeInteger(id)||id<1||id>2147483647||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(movieId))redirect("/admin/metadata?error=link");
 let d:Awaited<ReturnType<typeof movieTmdb>>;try{d=await movieTmdb(id);}catch{redirect(back+"&error=link");}
 const {data:m,error}=await supabase.from("movies").select("id,title,release_year,tmdb_id").eq("id",movieId).maybeSingle();
 const normalize=(v:string)=>v.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
 if(error||!m||!m.release_year||m.release_year!==Number(d.release_date?.slice(0,4))||normalize(m.title)!==normalize(d.title)||m.tmdb_id!==null&&m.tmdb_id!==id)redirect(back+"&error=link");
 if(m.tmdb_id!==id){
 const result=await supabase.from("movies").update({tmdb_id:id}).eq("id",movieId).is("tmdb_id",null).eq("title",m.title).eq("release_year",m.release_year).select("id").maybeSingle();
 if(result.error||!result.data)redirect(back+"&error=link");
 }
 revalidatePath("/movies");revalidatePath("/movies/"+movieId);revalidatePath("/admin/metadata");
 redirect(back+"&linked=1");
}
