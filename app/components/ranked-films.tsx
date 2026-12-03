import CatalogImage from "./catalog-image";
import Link from "next/link";
import type { LibraryMovie } from "../lib/library";
export default function RankedFilms({films,ranked=false}:{films:LibraryMovie[];ranked?:boolean}){
  return films.length ? <div className="omh-film-shelf">{films.map((film,i)=><Link key={film.id} href={"/movies/"+film.id} className="omh-shelf-card">
    <div className="movie-poster">{film.poster_url?<CatalogImage thumbnailWidth={500} src={film.poster_url} alt={film.title+" poster"} loading="lazy" decoding="async"/>:<div className="poster-placeholder"><strong>{film.title}</strong><small>{film.release_year}</small></div>}{ranked&&<span className="omh-rank">{i+1}</span>}</div>
    <h3>{film.title}</h3><p>{film.release_year ?? "Year unknown"}</p>{ranked&&film.communityScore!==null&&<p className="omh-score">{film.communityScore.toFixed(3)} / 10 · {film.communityCount} ratings</p>}
  </Link>)}</div> : <p className="detail-muted">No qualifying films yet.</p>;
}
