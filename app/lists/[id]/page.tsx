import Link from "next/link";
import {notFound} from "next/navigation";
import {createClient} from "../../lib/supabase/server";
export default async function PublicList({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{page?:string}>}){
 const {id}=await params;if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))notFound();
 const s=await createClient();const p=await searchParams;const page=Math.max(1,Math.min(10000,Math.floor(Number(p.page)||1)));const size=48;
 const list=await s.from("omh_movie_lists").select("id,name,description").eq("id",id).eq("visibility","public").maybeSingle();if(list.error||!list.data)notFound();
 const items=await s.from("omh_movie_list_items").select("movie_id,movie:movies!omh_movie_list_items_movie_id_fkey(id,title,release_year,poster_url)",{count:"exact"}).eq("list_id",id).order("created_at").order("movie_id").range((page-1)*size,page*size-1);
 return <main className="section"><div className="container"><Link href="/lists" className="back-link">← Community lists</Link><div className="eyebrow">Public member collection</div><h1 className="omh-page-title">{list.data.name}</h1><p>{list.data.description}</p>{items.error?<p role="alert">List films unavailable.</p>:<><p>{items.count??0} films</p><div className="movie-grid">{(items.data??[]).map(r=>{const m=Array.isArray(r.movie)?r.movie[0]:r.movie;return m?<Link className="movie-card" key={m.id} href={"/movies/"+m.id}><div className="movie-poster">{m.poster_url?<img src={m.poster_url} alt={m.title+" poster"}/>:<div className="poster-placeholder">{m.title}</div>}</div><div className="movie-card-content"><h3>{m.title}</h3><p>{m.release_year??"Unknown year"}</p></div></Link>:null;})}</div><nav className="omh-admin-actions">{page>1&&<Link href={"/lists/"+id+"?page="+(page-1)}>Previous</Link>}{(items.count??0)>page*size&&<Link href={"/lists/"+id+"?page="+(page+1)}>Next</Link>}</nav></>}</div></main>;
}
