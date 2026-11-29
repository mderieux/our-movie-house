import Link from "next/link";
import {notFound} from "next/navigation";
import {requireCatalogAdmin} from "../../access";
import {saveMovie} from "../../actions";
const fields=[["title","Title",250],["release_year","Release year",4],["runtime_minutes","Runtime (minutes)",5],["genre_1","Primary genre",100],["genre_2","Secondary genre",100],["imdb_rating","IMDb rating",5],["mpaa_rating","Content rating",100],["film_type_color_b&w","Film format / color",100],["production_studio","Production studio",250],["poster_url","Poster URL (HTTPS)",2000]] as const;
const editorial=[["synopsis","Synopsis",24000],["setting","Setting",4000],["major_themes","Major themes",4000],["central_message","Central message",4000],["directors_intent","Director's intent",16000],["three_interesting_facts","Interesting facts",16000]] as const;
export default async function EditMovie({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{saved?:string;error?:string}>}){
 const {supabase}=await requireCatalogAdmin();const {id}=await params;const status=await searchParams;const isNew=id==="new";
 if(!isNew&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))notFound();
 let movie:Record<string,unknown>={};if(!isNew){const {data,error}=await supabase.from("movies").select("*").eq("id",id).maybeSingle();if(error||!data)notFound();movie=data;}
 return <main className="section"><div className="container"><Link href="/admin" className="back-link">← Catalog Management</Link><div className="eyebrow">Restricted administration</div><h1 className="omh-page-title">{isNew?"Add a Movie":"Edit "+String(movie.title??"Movie")}</h1>
 {!isNew&&<p><Link href={"/admin/wikidata/images?kind=movie&id="+id}>Review poster source and license →</Link></p>}
 {status.saved&&<p className="account-alert account-success" role="status">Movie saved.</p>}{status.error&&<p className="account-alert account-error" role="alert">Unable to save. Check required fields, numeric ranges and the HTTPS poster URL.</p>}
 <form action={saveMovie} className="account-form account-card"><input type="hidden" name="id" value={isNew?"":id}/><h2>Film details</h2><div className="omh-admin-form-grid">{fields.map(([key,label,max])=><label key={key}>{label}<input name={key} defaultValue={String(movie[key]??"")} required={key==="title"} type={key==="poster_url"?"url":key==="release_year"||key==="runtime_minutes"||key==="imdb_rating"?"number":"text"} step={key==="imdb_rating"?"any":undefined} maxLength={max}/></label>)}</div><h2>Curated film analysis</h2>{editorial.map(([key,label,max])=><label key={key}>{label}<textarea name={key} rows={key==="synopsis"?9:5} defaultValue={String(movie[key]??"")} maxLength={max}/></label>)}<p className="detail-muted">Saving publishes the record to the film catalog. Existing movie IDs, ratings, credits and awards are preserved when editing.</p><button type="submit" className="button-primary">Save movie</button></form></div></main>;
}
