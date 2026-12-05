"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../access";
import {movieTmdb,posterUrl,productionStudio,tmdbPublicReady} from "../../lib/tmdb";
export async function importMetadata(form:FormData){
 const {supabase}=await requireCatalogAdmin();const id=Number(form.get("id"));
 if(form.get("confirm")!=="yes"||!Number.isSafeInteger(id)||id<1||id>2147483647)redirect("/admin/metadata?error=1");
 let d:Awaited<ReturnType<typeof movieTmdb>>;try{d=await movieTmdb(id);}catch{redirect("/admin/metadata?error=1");}
 const year=Number(d.release_date?.slice(0,4));if(!Number.isInteger(year)||!d.title?.trim())redirect("/admin/metadata?id="+id+"&error=1");
 const settings=await supabase.from("omh_catalog_publication_settings").select("cutoff_year").eq("singleton",true).maybeSingle();if(settings.error||!settings.data||year>settings.data.cutoff_year)redirect("/admin/metadata?id="+id+"&error=cutoff");
 let result=await supabase.rpc("omh_admin_import_tmdb_with_studio",{p_id:id,p_title:d.title,p_year:year,p_runtime:form.get("runtime")==="yes"&&d.runtime&&d.runtime>0?d.runtime:null,p_genre1:form.get("genre1")==="yes"?d.genres?.[0]?.name??null:null,p_genre2:form.get("genre2")==="yes"?d.genres?.[1]?.name??null:null,p_studio:form.get("studio")==="yes"?productionStudio(d):null,p_poster:form.get("poster")==="yes"?posterUrl(d.poster_path):null});
 // Missing RPC only: preserve existing imports until the reviewed migration is activated.
 if(result.error?.code==="PGRST202"&&form.get("studio")!=="yes")result=await supabase.rpc("omh_admin_import_tmdb",{p_id:id,p_title:d.title,p_year:year,p_runtime:form.get("runtime")==="yes"&&d.runtime&&d.runtime>0?d.runtime:null,p_genre1:form.get("genre1")==="yes"?d.genres?.[0]?.name??null:null,p_genre2:form.get("genre2")==="yes"?d.genres?.[1]?.name??null:null,p_poster:form.get("poster")==="yes"?posterUrl(d.poster_path):null});
 const {data,error}=result;
 if(error||typeof data!=="string")redirect("/admin/metadata?id="+id+"&error=1");
 revalidatePath("/");revalidatePath("/admin");if(form.get("next")==="trailer")redirect("/admin/trailers?movie="+data+"&discover=yes");redirect("/admin/movies/"+data+"?saved=1");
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
