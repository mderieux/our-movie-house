import CatalogImage from "../../components/catalog-image";
import Link from "next/link";
import CommonsCredit from "../../components/commons-credit";
import type {Metadata} from "next";
import {supabase as publicClient} from "../../lib/supabase";
import {publicMetadata,cleanDescription,imageUrl,uuidPattern,jsonLd,SITE_ORIGIN} from "../../lib/seo";
import {changeFollow} from "../follow-actions";
import {loadAwards,awardOrganization} from "../../lib/awards";
import { notFound } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import {getHiddenFeatures} from "../../lib/feature-preferences-server";
import {featureVisible} from "../../lib/feature-preferences";

type Film = {id:string;title:string;release_year:number|null;poster_url:string|null;genre_1:string|null;genre_2:string|null;imdb_rating:number|null};
type Credit = {credit_type:string|null;role_importance:string|null;character_name:string|null};
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{
 const {id}=await params;if(!uuidPattern.test(id))return {title:"Person not found",robots:{index:false,follow:false}};
 const {data,error}=await publicClient.from("people").select("name,biography,photo_url").eq("id",id).maybeSingle();if(error)throw error;if(!data)return {title:"Person not found",robots:{index:false,follow:false}};
 return publicMetadata(data.name,cleanDescription(data.biography,"Explore the films and career of "+data.name+" at Our Movie House."),"/people/"+id,imageUrl(data.photo_url));
}
export default async function PersonPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{follow?:string}>}) {
  const {id}=await params;const followStatus=(await searchParams).follow;
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
  const supabase=await createClient();
  const {data:person,error}=await supabase.from("people").select("id,person_id,name,birth_year,death_year,birth_date,death_date,biography,photo_url,wikidata_id,commons_image_credit").eq("id",id).maybeSingle();
  if(error) throw new Error("Unable to load person");
  if(!person) notFound();
  const {data:{user}}=await supabase.auth.getUser();
  const hidden=await getHiddenFeatures(user);
  const following=user?await supabase.from("omh_person_follows").select("person_id").eq("user_id",user.id).eq("person_id",id).maybeSingle():{data:null,error:null};
  const films=new Map<string,{movie:Film;credits:Credit[]}>();
  let creditError=false;
  for(let offset=0;;offset+=500){
    const {data,error}=await supabase.from("movie_cast").select("id,credit_type,role_importance,character_name,movie:movies!movie_cast_movie_id_fkey(id,title,release_year,poster_url,genre_1,genre_2,imdb_rating)").eq("person_id",person.person_id).order("id").range(offset,offset+499);
    if(error){creditError=true;break;}
    for(const r of data??[]){
      const movie=(Array.isArray(r.movie)?r.movie[0]:r.movie) as Film|null;
      if(!movie)continue;
      const item=films.get(movie.id)??{movie,credits:[]};
      item.credits.push({credit_type:r.credit_type,role_importance:r.role_importance,character_name:r.character_name});
      films.set(movie.id,item);
    }
    if(!data||data.length<500)break;
  }
  const collection=[...films.values()].sort((a,b)=>(b.movie.release_year??0)-(a.movie.release_year??0)||a.movie.title.localeCompare(b.movie.title));
  const roles=[...new Set(collection.flatMap(f=>f.credits.map(c=>c.credit_type?.trim()==="Lead Actor"?"Actor":c.credit_type?.trim()).filter(Boolean)))].sort();
  const ratings:Record<string,number>={};
  let ratingsError=false;
  if(user){
    const ids=[...films.keys()];
    for(let i=0;i<ids.length;i+=100){
      const {data,error}=await supabase.from("ratings").select("movie_id,score").eq("user_id",user.id).in("movie_id",ids.slice(i,i+100));
      if(error){ratingsError=true;break;}
      for(const r of data??[])if(r.score!=null&&Number.isFinite(Number(r.score)))ratings[r.movie_id]=Number(r.score);
    }
  }
  const {awards,failed:awardError}=await loadAwards();
  const personAwards=awards.filter(a=>films.has(a.movie_id)&&a.recipient?.split(",").some(n=>n.trim().toLowerCase()===person.name.trim().toLowerCase()));
  return <main className="movie-detail-page omh-person-page"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd({"@context":"https://schema.org","@type":"Person",name:person.name,url:SITE_ORIGIN+"/people/"+id,...(imageUrl(person.photo_url)?{image:imageUrl(person.photo_url)}:{})})}}/><div className="container">
    <Link href="/people" className="back-link">← Back to People of Cinema</Link>
    <section className="movie-detail omh-detail-hero">
      <div className="movie-detail-poster">{person.photo_url?<CatalogImage className="omh-person-photo" data-person-id={person.id} src={person.photo_url} alt={person.name}/>:<div className="poster-placeholder"><span>OUR MOVIE HOUSE</span><strong>{person.name}</strong></div>}</div>
      <div className="movie-detail-info"><CommonsCredit credit={person.commons_image_credit} url={person.photo_url} displayGrayscale={person.id!=="5aa26970-1148-456e-a171-b22e392f402c"}/>
        <div className="eyebrow">Behind the Magic</div><h1>{person.name}</h1>
        <p className="movie-detail-year">{person.birth_year??""}{person.death_year?"–"+person.death_year:""}</p>
        <p className="movie-detail-genres">{roles.join(" · ")}</p>{person.wikidata_id&&<p className="detail-muted">Selected metadata: <a href={"https://www.wikidata.org/wiki/"+person.wikidata_id} target="_blank" rel="noopener noreferrer">Wikidata ({person.wikidata_id}) ↗</a></p>}
        {!creditError&&<p>{collection.length} films in the Our Movie House collection</p>}
        {user&&!following.error&&<form action={changeFollow}><input type="hidden" name="person" value={id}/><input type="hidden" name="action" value={following.data?"unfollow":"follow"}/><button className="button-secondary" type="submit">{following.data?"Unfollow":"Follow person"}</button></form>}{!user&&<Link href="/login" className="button-secondary">Sign in to follow</Link>}{following.error||followStatus==="error"?<p role="alert">Following unavailable.</p>:followStatus==="saved"?<p role="status">Follow list updated.</p>:null}
        <nav className="omh-detail-nav" aria-label="Person sections"><a href="#biography">Biography</a><a href="#filmography">Filmography</a><a href="#recognition">Awards</a></nav>
      </div>
    </section>
    <section id="biography" className="detail-section omh-editorial"><h2>Biography</h2>{person.biography?<p className="detail-prose">{person.biography}</p>:<p className="detail-muted">Biography not yet added.</p>}</section>
    <section id="recognition" className="detail-section omh-editorial">
      <h2>Awards &amp; Recognition</h2><p className="detail-muted">Recorded awards for this person in catalog films; not a complete career history.</p>{awardError?<p>Awards temporarily unavailable.</p>:personAwards.length===0?<p>No matching award records added yet.</p>:personAwards.map(a=><p key={a.id}><strong>{a.result==="Won"?"🏆 Won":a.result}</strong> · {awardOrganization(a.organization)} ({a.event_year}) · {a.category} — <Link href={"/movies/"+a.movie_id}>{films.get(a.movie_id)?.movie.title}</Link></p>)}</section><section id="filmography" className="detail-section omh-editorial"><div className="eyebrow">Explore the collection</div><h2>Filmography</h2>
      <p className="detail-muted">Films currently included in Our Movie House, not a complete career filmography.</p>
      {user&&featureVisible("/discover",hidden)&&featureVisible("/people",hidden)&&<p><Link className="button-secondary" href={"/discover?person="+id+"#person-discoveries"}>Discover films I haven’t rated or logged →</Link></p>}
      {creditError?<p role="alert">Unable to load filmography. Please refresh.</p>:!collection.length?<p>No linked films yet.</p>:<>
        {ratingsError&&<p role="alert">Your ratings could not be fully loaded.</p>}
        <div className="movie-grid" style={{marginTop:20}}>
          {collection.map(({movie,credits})=><Link href={"/movies/"+movie.id} className="movie-card" key={movie.id}>
            <div className="movie-poster">{movie.poster_url?<CatalogImage src={movie.poster_url} alt={movie.title+" poster"} loading="lazy"/>:<div className="poster-placeholder"><span>OUR MOVIE HOUSE</span><strong>{movie.title}</strong></div>}</div>
            <div className="movie-card-content"><h3>{movie.title}</h3><p>{movie.release_year??"Year unknown"}</p>
              {credits.map((c,i)=><p key={i}>{[c.credit_type?.trim(),c.role_importance?.trim()!==c.credit_type?.trim()?c.role_importance:null,c.character_name?"as "+c.character_name:null].filter(Boolean).join(" · ")}</p>)}
              {user&&!ratingsError&&<div style={{padding:8,marginTop:8,background:ratings[movie.id]!=null?"var(--burgundy)":"var(--background)",color:ratings[movie.id]!=null?"#fffdf8":"var(--muted)",textAlign:"center",borderRadius:4}}><span style={{display:"block",fontSize:10,fontWeight:700}}>MY RATING</span><strong>{ratings[movie.id]!=null?ratings[movie.id].toFixed(3):"Not yet rated"}</strong></div>}
              {movie.imdb_rating!=null&&<p className="movie-rating">IMDb {movie.imdb_rating}</p>}
            </div>
          </Link>)}
        </div>
      </>}
    </section>
  </div></main>;
}
