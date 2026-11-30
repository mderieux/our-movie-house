import type {Metadata} from "next";
import {supabase as publicClient} from "../../lib/supabase";
import {publicMetadata,cleanDescription,uuidPattern} from "../../lib/seo";
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{
 const {id}=await params;if(!uuidPattern.test(id))return {title:"Collection not found",robots:{index:false,follow:false}};
 const {data,error}=await publicClient.from("omh_editorial_collections").select("name,description").eq("id",id).eq("published",true).maybeSingle();if(error)throw error;if(!data)return {title:"Collection not found",robots:{index:false,follow:false}};
 return publicMetadata(data.name,cleanDescription(data.description,"Discover "+data.name+" at Our Movie House."),"/collections/"+id);
}
import Link from "next/link";
import {notFound} from "next/navigation";
import {createClient} from "../../lib/supabase/server";
export default async function Collection({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{page?:string}>}){
 const {id}=await params;const p=await searchParams;if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))notFound();
 const s=await createClient();const page=Math.max(1,Math.min(10000,Math.floor(Number(p.page)||1)));const size=48;
 const c=await s.from("omh_editorial_collections").select("id,name,description,season").eq("id",id).eq("published",true).maybeSingle();if(c.error||!c.data)notFound();
 const items=await s.from("omh_editorial_collection_items").select("movie_id,movie:movies!omh_editorial_collection_items_movie_id_fkey(id,title,release_year,poster_url)",{count:"exact"}).eq("collection_id",id).order("added_at").order("movie_id").range((page-1)*size,page*size-1);
 return <main className="section omh-collections-page"><div className="container"><Link href="/collections" className="back-link">← Collections</Link><div className="eyebrow">{c.data.season}</div><h1 className="omh-page-title">{c.data.name}</h1><p className="account-intro">{c.data.description}</p>{items.error?<p role="alert">Film collection unavailable.</p>:<><p className="collection-count">{items.count??0} films</p><div className="movie-grid">{(items.data??[]).map(r=>{const m=Array.isArray(r.movie)?r.movie[0]:r.movie;return m?<Link key={m.id} href={"/movies/"+m.id} className="movie-card"><div className="movie-poster">{m.poster_url?<img src={m.poster_url} alt={m.title+" poster"} loading="lazy"/>:<div className="poster-placeholder">{m.title}</div>}</div><div className="movie-card-content"><h3>{m.title}</h3><p>{m.release_year??"Unknown year"}</p></div></Link>:null;})}</div></>}<nav className="omh-admin-actions">{page>1&&<Link href={"/collections/"+id+"?page="+(page-1)}>Previous</Link>}{(items.count??0)>page*size&&<Link href={"/collections/"+id+"?page="+(page+1)}>Next</Link>}</nav></div></main>;
}
