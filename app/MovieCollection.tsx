
"use client";

import CatalogImage from "./components/catalog-image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {personalRankMap} from "./lib/personal-rankings";

export type Movie = {
  id: string;
  title: string;
  release_year: number | null;
  poster_url: string | null;
  genre_1: string | null;
  genre_2: string | null;
  runtime_minutes: number | null;
};

type MovieCollectionProps = {
  movies: Movie[];
  castByMovie?: Record<string,string[]>;
  awardsByMovie?: Record<string,{organization:string;event_year:number;category:string;result:string}[]>;
  personalRatings: Record<string, number>;
  communityRatings?: Record<string,number>;
  externalRatings?: Record<string,number>;
  tmdbEnabled?: boolean;
  statuses?: Record<string,string[]>;
  showPersonalStatuses?: boolean;
  hiddenIndicatorKeys?: string[];
  isSignedIn: boolean;
  personalRatingsUnavailable?: boolean;
  personalRanking?: boolean;
};

export default function MovieCollection({
  movies,
  awardsByMovie,
  castByMovie,
  personalRatings,
  communityRatings = {},
  externalRatings = {},
  tmdbEnabled = false,
  statuses = {},
  showPersonalStatuses = false,
  hiddenIndicatorKeys = [],
  isSignedIn,
  personalRatingsUnavailable = false,
  personalRanking = false,
}: MovieCollectionProps) {
  const indicators = [{key:"owned",symbol:"▣",label:"I own this movie"},{key:"rated",symbol:"★",label:"I rated this movie"},{key:"watchlist",symbol:"♡",label:"On my watchlist"},{key:"watched",symbol:"✓",label:"Logged in my movie diary"},{key:"rewatch",symbol:"↻",label:"Would watch again"},{key:"family",symbol:"♧",label:"Another member of one of my family groups shares this movie"}];
  const hiddenIndicators = hiddenIndicatorKeys;
  const [awardFilter,setAwardFilter]=useState("all");
  const [awardYear,setAwardYear]=useState("all");
  const awardYears=[...new Set(Object.values(awardsByMovie??{}).flat().map(a=>a.event_year))].sort((a,b)=>a-b);
  const [search, setSearch] = useState("");
  const [page,setPage]=useState(1);
  const [view,setView]=useState<"grid"|"carousel">("grid");
  const [active,setActive]=useState(0);
  const track=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(!personalRanking){try{if(localStorage.getItem("omh-catalog-view")==="carousel")setView("carousel");}catch{}}},[personalRanking]);
  function changeView(next:"grid"|"carousel"){setView(next);setActive(0);try{localStorage.setItem("omh-catalog-view",next);}catch{}}
  const pageSize=40;
  const [genre, setGenre] = useState("all");
  const [decade, setDecade] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const defaultSort = isSignedIn && !personalRatingsUnavailable ? "personal-high" : "community-high";
  const [sortBy, setSortBy] = useState(defaultSort);
  const personalRanks = useMemo(()=>personalRanking&&isSignedIn?personalRankMap(movies,personalRatings):new Map<string,number>(),[personalRanking,isSignedIn,movies,personalRatings]);

  const genres = useMemo(
    () =>
      Array.from(
        new Set(
          movies
            .flatMap((movie) => [
              movie.genre_1,
              movie.genre_2,
            ])
            .filter(
              (value): value is string =>
                Boolean(value)
            )
        )
      ).sort(),
    [movies]
  );

  const decades = useMemo(
    () =>
      Array.from(
        new Set(
          movies
            .filter((movie) => movie.release_year != null)
            .map(
              (movie) =>
                Math.floor(movie.release_year! / 10) * 10
            )
        )
      ).sort((a, b) => a - b),
    [movies]
  );

  const filteredMovies = useMemo(() => {
    const query = search.toLowerCase().trim();

    const results = movies.filter((movie) => {
      const awards=(awardsByMovie?.[movie.id]??[]).filter(a=>awardYear==="all"||a.event_year===Number(awardYear));
      if(awardYear!=="all"&&!awards.length)return false;
      if(awardFilter!=="all"&&!awards.some(a=>a.result==="Won"&&(awardFilter==="any"||(awardFilter==="picture"?a.organization==="AMPAS"&&/^(best (motion )?picture|outstanding (production|motion picture))$/i.test(a.category):a.organization===awardFilter))))return false;
      const personalRating = personalRatings[movie.id];

      const movieGenres = [
        movie.genre_1,
        movie.genre_2,
      ].filter(Boolean);

      const searchableText = [
        movie.title,
        movie.release_year,
        ...movieGenres,
        ...(castByMovie?.[movie.id]??[]),
      ]
        .join(" ")
        .toLowerCase();

      if (
        query &&
        !query.split(/\s+/).every(
          (word) => searchableText.includes(word)
        )
      ) {
        return false;
      }

      if (
        genre !== "all" &&
        !movieGenres.includes(genre)
      ) {
        return false;
      }

      if (decade !== "all") {
        const year = movie.release_year;

        if (
          year == null ||
          Math.floor(year / 10) * 10 !== Number(decade)
        ) {
          return false;
        }
      }

      if (isSignedIn) {
        if (
          ratingFilter === "rated" &&
          personalRating == null
        ) {
          return false;
        }

        if (
          ratingFilter === "unrated" &&
          personalRating != null
        ) {
          return false;
        }

        if (ratingFilter.startsWith("range-")) {
          const minimum = Number(
            ratingFilter.replace("range-", "")
          );

          const maximum = minimum + 1;

          if (
            personalRating == null ||
            personalRating < minimum ||
            (minimum === 9
              ? personalRating > 10
              : personalRating >= maximum)
          ) {
            return false;
          }
        }
      }

      return true;
    });

    results.sort((a, b) => {
      switch (sortBy) {
        case "title-az":
          return a.title.localeCompare(b.title);

        case "title-za":
          return b.title.localeCompare(a.title);

        case "oldest":
          return (
            (a.release_year ?? Infinity) -
            (b.release_year ?? Infinity)
          ) || a.title.localeCompare(b.title);

        case "community-high":
        case "community-low":
        case "personal-high":
        case "personal-low":
        case "personal-unrated": {
          const personal = sortBy.startsWith("personal-") && isSignedIn;
          const community = sortBy.startsWith("community-");
          const aScore = personal ? personalRatings[a.id] : community ? communityRatings[a.id] : undefined;
          const bScore = personal ? personalRatings[b.id] : community ? communityRatings[b.id] : undefined;
          const aRated = aScore != null && Number.isFinite(Number(aScore));
          const bRated = bScore != null && Number.isFinite(Number(bScore));
          const unratedFirst = sortBy.endsWith("-unrated");
          if (aRated !== bRated) return (aRated ? -1 : 1) * (unratedFirst ? -1 : 1);
          if (aRated && bRated) {
            const difference = sortBy.endsWith("-low")
              ? Number(aScore) - Number(bScore)
              : Number(bScore) - Number(aScore);
            if (difference) return difference;
          }
          return a.title.localeCompare(b.title) || (a.release_year ?? 0) - (b.release_year ?? 0) || a.id.localeCompare(b.id);
        }

        default:
          return (
            (b.release_year ?? 0) -
            (a.release_year ?? 0)
          );
      }
    });

    return results;
  }, [
    movies,
    personalRatings,
    communityRatings,
    search,
    genre,
    decade,
    ratingFilter,
    awardFilter,awardYear,awardsByMovie,castByMovie,
    sortBy,
    isSignedIn,
  ]);

  const activeFilters=[genre,decade,ratingFilter,awardFilter,awardYear].filter(v=>v!=="all").length;
  const totalPages=Math.max(1,Math.ceil(filteredMovies.length/pageSize));
  const currentPage=Math.min(page,totalPages);
  const first=personalRanking?(currentPage-1)*pageSize:0;
  const displayedMovies=personalRanking?filteredMovies.slice(first,first+pageSize):filteredMovies;
  const carousel=!personalRanking&&view==="carousel";
  const filterKey=JSON.stringify([search,genre,decade,ratingFilter,awardFilter,awardYear,sortBy]);
  useEffect(()=>{if(carousel){track.current?.scrollTo({left:0,behavior:"auto"});setActive(0);}},[carousel,filterKey]);
  function goToPoster(index:number){
    const el=track.current,child=el?.children[Math.max(0,Math.min(displayedMovies.length-1,index))] as HTMLElement|undefined;
    if(!el||!child)return;
    const box=el.getBoundingClientRect(),card=child.getBoundingClientRect();
    el.scrollTo({left:el.scrollLeft+card.left+card.width/2-box.left-el.clientWidth/2,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
  }
  function updateActive(){
    const el=track.current;if(!el||el.children.length<2){setActive(0);return;}
    const first=el.children[0] as HTMLElement,second=el.children[1] as HTMLElement;
    const step=second.offsetLeft-first.offsetLeft;
    const offset=el.scrollLeft+el.clientWidth/2-first.offsetLeft-first.offsetWidth/2;
    if(step>0)setActive(Math.max(0,Math.min(displayedMovies.length-1,Math.round(offset/step))));
  }
  function goToPage(next:number) {
    setPage(Math.max(1,Math.min(next,totalPages)));
    document.getElementById('movie-results')?.focus();
  }

  function resetFilters() {
    setPage(1);
    setAwardFilter("all");setAwardYear("all");
    setSearch("");
    setGenre("all");
    setDecade("all");
    setRatingFilter("all");
    setSortBy(defaultSort);
  }


  return (
    <>
      <section
        className="omh-catalog-filter-panel"
        aria-label="Movie search and filters"
        
      >
        <div className="omh-catalog-search-sort"><div className="omh-catalog-search-field"><label
          htmlFor="movie-search"
          className="omh-filter-label"
        >
          SEARCH THE COLLECTION
        </label>

        <input
          id="movie-search"
          type="search"
          placeholder="Title, year, genre, cast or crew…"
          value={search}
          onChange={(event) => {setPage(1); setSearch(event.target.value);}}
          className="omh-filter-control omh-filter-search"
        /></div>

        {!personalRanking&&<div className="omh-catalog-primary-sort">
          <div>
            <label
              htmlFor="movie-sort"
              className="omh-filter-label"
            >
              SORT BY
            </label>

            <select
              id="movie-sort"
              value={sortBy}
                disabled={personalRanking}
              onChange={(event) => {setPage(1); setSortBy(event.target.value);}}
              className="omh-filter-control"
            >
              {isSignedIn && (
                <optgroup label={personalRatingsUnavailable?"My Ratings (temporarily unavailable)":"My Ratings"} disabled={personalRatingsUnavailable}>
                  <option value="personal-high">My Ratings — Highest to Lowest</option>
                  <option value="personal-low">My Ratings — Lowest to Highest</option>
                  <option value="personal-unrated">My Ratings — Unrated First</option>
                </optgroup>
              )}
              <optgroup label="Community Ratings">
                <option value="community-high">Community Ratings — Highest to Lowest</option>
                <option value="community-low">Community Ratings — Lowest to Highest</option>
              </optgroup>
              <optgroup label="Release Date and Title">
                <option value="newest">Release Year — Newest First</option>
                <option value="oldest">Release Year — Oldest First</option>
                <option value="title-az">Title A–Z</option>
                <option value="title-za">Title Z–A</option>
              </optgroup>
            </select>
          </div>
        </div>}</div>
        <details className="omh-catalog-advanced">
          <summary>Filters{activeFilters>0?" ("+activeFilters+" active)":""}</summary>
          <div className="omh-catalog-filter-grid">
          <div>
            <label
              htmlFor="movie-genre"
              className="omh-filter-label"
            >
              GENRE
            </label>

            <select
              id="movie-genre"
              value={genre}
              onChange={(event) => {setPage(1); setGenre(event.target.value);}}
              className="omh-filter-control"
            >
              <option value="all">All Genres</option>

              {genres.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="movie-decade"
              className="omh-filter-label"
            >
              DECADE
            </label>

            <select
              id="movie-decade"
              value={decade}
              onChange={(event) => {setPage(1); setDecade(event.target.value);}}
              className="omh-filter-control"
            >
              <option value="all">All Decades</option>

              {decades.map((item) => (
                <option key={item} value={item}>
                  {item}s
                </option>
              ))}
            </select>
          </div>

          {isSignedIn && (
            <div>
              <label
                htmlFor="personal-rating"
                className="omh-filter-label"
              >
                MY RATINGS
              </label>

              <select
                id="personal-rating"
                disabled={personalRatingsUnavailable}
                value={ratingFilter}
                onChange={(event) => {setPage(1); setRatingFilter(event.target.value);}}
                className="omh-filter-control"
              >
                <option value="all">All Ratings</option>
                <option value="rated">Rated Movies</option>
                <option value="unrated">
                  Unrated Movies
                </option>

                {[9, 8, 7, 6, 5, 4, 3, 2, 1].map(
                  (minimum) => (
                    <option
                      key={minimum}
                      value={`range-${minimum}`}
                    >
                      {minimum === 9
                        ? "9.000 – 10.000"
                        : `${minimum}.000 – ${minimum}.999`}
                    </option>
                  )
                )}
              </select>
            </div>
          )}



          {awardsByMovie&&<><div><label htmlFor="award-filter" className="omh-filter-label">RECORDED AWARDS</label><select id="award-filter" className="omh-filter-control" value={awardFilter} onChange={e=>{setPage(1);setAwardFilter(e.target.value);}}><option value="all">All films</option><option value="any">Any award winner</option><option value="picture">Oscar Best Picture winners</option><option value="AMPAS">Oscar winners</option><option value="HFPA">Golden Globe winners</option><option value="BAFTA">BAFTA winners</option>{[...new Set(Object.values(awardsByMovie).flat().map(a=>a.organization))].filter(o=>!["AMPAS","HFPA","BAFTA"].includes(o)).sort().map(o=><option key={o} value={o}>{o} winners</option>)}</select></div><div><label htmlFor="award-year" className="omh-filter-label">CEREMONY YEAR</label><select id="award-year" className="omh-filter-control" value={awardYear} onChange={e=>{setPage(1);setAwardYear(e.target.value);}}><option value="all">All years</option>{awardYears.map(y=><option key={y} value={y}>{y}</option>)}</select></div></>}

          </div>
        </details>

        <div className="omh-filter-footer">
          <p
            className="collection-count"
            aria-live="polite"
            style={{ margin: 0 }}
          >
            {personalRanking?<>Showing {filteredMovies.length?first+1:0}–{Math.min(first+pageSize,filteredMovies.length)} of {filteredMovies.length} films</>:<>{filteredMovies.length} {filteredMovies.length===1?"film":"films"} found</>}
          </p>

          {(search.trim()||activeFilters>0||sortBy!==defaultSort)&&<button
            type="button"
            className="button-secondary"
            onClick={resetFilters}
          >
            Clear All
          </button>}
        </div>
      </section>

      <div className="omh-catalog-result-heading"><h2 id="movie-results" tabIndex={-1} className="omh-catalog-results-title">{personalRanking?"Your ranked movie gallery":"Movie results"}</h2>
      {showPersonalStatuses && <details className="omh-catalog-legend"><summary>Poster icons — legend &amp; display options</summary><div style={{display:"flex",flexWrap:"wrap",gap:12,marginTop:8}}>{indicators.map(item=><span key={item.key} style={{display:"inline-flex",alignItems:"center",gap:5}}><strong aria-hidden="true">{item.symbol}</strong>{item.label}{hiddenIndicators.includes(item.key)?" (hidden)":""}</span>)}</div><p><Link href="/profile/features">Customize and save poster icons to my account</Link></p></details>}
      </div>
      {personalRanking&&<p className="detail-muted">{personalRanks.size} ranked · {movies.length-personalRanks.size} unrated. Ranking numbers reflect your entire catalog, even when filtered.</p>}
      {!personalRanking&&<div className="omh-catalog-view-switch" role="group" aria-label="Movie catalog view"><button type="button" aria-pressed={view==="grid"} onClick={()=>changeView("grid")}>Poster grid</button><button type="button" aria-pressed={view==="carousel"} onClick={()=>changeView("carousel")}>Carousel</button></div>}
      {carousel&&filteredMovies.length>0&&<div className="omh-catalog-carousel-controls"><button className="button-secondary" type="button" aria-label="Previous movie" disabled={active===0} onClick={()=>goToPoster(active-1)}>‹</button><span aria-live="polite">{active+1} / {filteredMovies.length}</span><button className="button-secondary" type="button" aria-label="Next movie" disabled={active>=filteredMovies.length-1} onClick={()=>goToPoster(active+1)}>›</button></div>}
      <style>{`
        .omh-catalog-view-switch{display:flex;justify-content:flex-end;gap:4px;margin:0 0 12px}
        .omh-catalog-view-switch button{font:inherit;font-size:.85rem;color:var(--burgundy);background:var(--surface);border:1px solid var(--border);border-radius:6px;padding:9px 14px;min-height:44px;cursor:pointer}
        .omh-catalog-view-switch button[aria-pressed=true]{background:var(--burgundy);color:white;border-color:var(--burgundy)}
        .omh-catalog-carousel-controls{display:flex;align-items:center;justify-content:center;gap:12px;margin-bottom:12px}
        .omh-catalog-carousel-controls button{min-width:44px;min-height:44px;font-size:1.2rem}
        #omh-page-content .omh-catalog-carousel{--slide-width:clamp(140px,60vw,230px);display:flex;position:relative;gap:16px;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;padding:8px max(0px,calc((100% - var(--slide-width))/2)) 18px;scrollbar-width:thin}
        #omh-page-content .omh-catalog-carousel>.movie-card{flex:0 0 var(--slide-width);min-width:0;scroll-snap-align:center}
        #omh-page-content .omh-catalog-continuous-grid>.movie-card{content-visibility:auto;contain-intrinsic-size:auto 400px}
        @media(max-width:600px){.omh-catalog-view-switch{justify-content:flex-start}}
      `}</style>
      {filteredMovies.length === 0 ? (
        <div className="collection-message">
          <h3>No matching movies found.</h3>
          <p>Try changing your search or filters.</p>
          {isSignedIn&&!personalRanking&&search.trim()&&<p>Missing a classic released before 1970? <Link className="button-secondary" href={"/movies/suggest?"+new URLSearchParams({q:search.trim().slice(0,200)})}>Suggest a Classic</Link></p>}
        </div>
      ) : (
        <div className={carousel?"omh-catalog-carousel":"movie-grid"+(!personalRanking?" omh-catalog-continuous-grid":"")} ref={carousel?track:undefined} onScroll={carousel?updateActive:undefined} tabIndex={carousel?0:undefined} role={carousel?"region":undefined} aria-label={carousel?"Swipeable movie catalog":undefined} onKeyDown={carousel?e=>{if(e.target!==e.currentTarget)return;if(["ArrowLeft","ArrowRight","Home","End"].includes(e.key)){e.preventDefault();goToPoster(e.key==="Home"?0:e.key==="End"?displayedMovies.length-1:active+(e.key==="ArrowRight"?1:-1));}}:undefined}>
          {displayedMovies.map((movie,index) => {
            const movieGenres = [
              movie.genre_1,
              movie.genre_2,
            ]
              .filter(Boolean)
              .join(" / ");

            const personalRating =
              personalRatings[movie.id];

            return (
              <Link
                href={`/movies/${movie.id}`}
                className="movie-card"
                key={movie.id}
              >
                <div className="movie-poster omh-catalog-poster">
                  {movie.poster_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <CatalogImage
                      thumbnailWidth={500}
                      src={movie.poster_url}
                      alt={`${movie.title} poster`}
                      loading={index<2?"eager":"lazy"}
                      fetchPriority={index===0?"high":undefined}
                      decoding="async"
                    />
                  ) : (
                    <div className="poster-placeholder">
                      <span>OUR MOVIE HOUSE</span>
                      <strong>{movie.title}</strong>

                      {movie.release_year && (
                        <small>
                          {movie.release_year}
                        </small>
                      )}
                    </div>
                  )}
                  {personalRanking&&personalRanks.has(movie.id)&&<span className="omh-personal-rank" aria-label={"Personal rank "+personalRanks.get(movie.id)} title={"Personal rank "+personalRanks.get(movie.id)}>#{personalRanks.get(movie.id)}</span>}
                  {showPersonalStatuses && <div className="omh-poster-indicators">{indicators.filter(item=>statuses[movie.id]?.includes(item.key)&&!hiddenIndicators.includes(item.key)).map(item=><span key={item.key} title={item.label} role="img" aria-label={item.label} className="omh-poster-indicator">{item.symbol}</span>)}</div>}
                </div>

                <div className="movie-card-content">
                  <h3>{movie.title}</h3>

                  <p>
                    {movie.release_year ?? "Year unknown"}
                  </p>

                  {movieGenres && <p>{movieGenres}</p>}

                  {isSignedIn && (
                    <div className="omh-catalog-personal-score" data-rated={personalRating!=null}>
                      <span className="omh-score-label">
                        My Rating
                      </span>

                      <strong>
                        {personalRating != null
                          ? `★ ${Number(
                              personalRating
                            ).toFixed(3)}`
                          : personalRatingsUnavailable?"Unavailable":"Not yet rated"}
                      </strong>
                    </div>
                  )}

                  <div className="omh-catalog-reference-scores">
                    <span><strong>Community</strong> {communityRatings[movie.id]!=null?communityRatings[movie.id].toFixed(2):"—"}</span>
                    <span><strong>TMDB</strong> {externalRatings[movie.id]!=null?externalRatings[movie.id].toFixed(2):tmdbEnabled?"—":"Coming soon"}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
      {personalRanking&&totalPages>1&&<nav aria-label={personalRanking?"Personal rankings pages":"Movie catalog pages"} className="omh-load-more" style={{display:"flex",flexWrap:"wrap",justifyContent:"center",alignItems:"center",gap:12}}>
        <button type="button" className="button-secondary" disabled={currentPage===1} onClick={()=>goToPage(currentPage-1)}>← Previous</button>
        <span aria-live="polite">Page {currentPage} of {totalPages}</span>
        <button type="button" className="button-secondary" disabled={currentPage===totalPages} onClick={()=>goToPage(currentPage+1)}>Next →</button>
      </nav>}
    </>
  );
}
