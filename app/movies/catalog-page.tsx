import { redirect } from "next/navigation";
import { loadAwards, type Award } from "../lib/awards";
import {getCachedPublicMovies as getMovies} from "../lib/public-catalog-cache";
import {createClient,getRenderUser} from "../lib/supabase/server";
import MovieCollection, { type Movie } from "../MovieCollection";
import Link from "next/link";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import {tmdbPublicReady} from "../lib/tmdb";


export default async function CatalogPage({personalRanking=false}:{personalRanking?:boolean}) {
  let movies: Movie[] = [];
  let movieLoadError = false;
  let personalRatingLoadError = false;

  const personalRatings: Record<string, number> = {};

  // Retrieve the signed-in member.

  const supabase = await createClient();

  const movieRequest = getMovies().catch(error => {
    console.error("Unable to load the movie collection:", error);
    movieLoadError = true;
    return [];
  });
  const awardRequest = loadAwards();
  // Both credit tables are public. Normalize legacy movie codes to the catalog UUID.
  const castRequest = (async()=>{
    const names:Record<string,string[]>={};
    async function readCredits(table:"movie_cast"|"movie_credits"){
      for(let offset=0;;offset+=500){
        const selection=table==="movie_cast"
          ?"movies!movie_cast_movie_id_fkey(id),people!movie_cast_person_id_fkey(name)"
          :"movies!movie_credits_movie_id_fkey(id),people!movie_credits_person_id_fkey(name)";
        const {data,error}=await supabase.from(table).select(selection).order("id").range(offset,offset+499);
        if(error){console.error("Unable to load catalog credits:",table,error.message);return false;}
        for(const row of (data??[]) as unknown as {movies:{id:string}|{id:string}[]|null;people:{name:string}|{name:string}[]|null}[]){
          const movie=Array.isArray(row.movies)?row.movies[0]:row.movies;
          const person=Array.isArray(row.people)?row.people[0]:row.people;
          if(movie?.id&&person?.name){const list=names[movie.id]??=[];if(!list.includes(person.name))list.push(person.name);}
        }
        if((data??[]).length<500)return true;
      }
    }
    const completed=await Promise.all([readCredits("movie_cast"),readCredits("movie_credits")]);
    return {names,failed:completed.some(ok=>!ok)};
  })().catch(()=>({names:{} as Record<string,string[]>,failed:true}));
  const {
    data: { user },
  } = await getRenderUser();

  if(personalRanking && !user) redirect("/login?next=%2Fmy-movie-house%2Frankings#auth-signin");
  const hidden = await getHiddenFeatures(user);
  const communityRatings: Record<string,number> = {};
  const externalRatings: Record<string,number>={};
  const tmdbEnabled=tmdbPublicReady();
  const externalRequest=tmdbEnabled?(async()=>{
    // Independent provider snapshot; fail closed if the staged schema is not yet installed.
    for(let offset=0;;offset+=500){
      const {data,error}=await supabase.from("omh_tmdb_rating_cache").select("movie_id,average").gte("fetched_at",new Date(Date.now()-7*86400000).toISOString()).lte("fetched_at",new Date().toISOString()).order("movie_id").range(offset,offset+499);
      if(error){for(const id of Object.keys(externalRatings))delete externalRatings[id];return;}
      for(const row of data??[]){const value=Number(row.average);if(row.average!=null&&Number.isFinite(value)&&value>=0&&value<=10)externalRatings[row.movie_id]=value;}
      if((data??[]).length<500)return;
    }
  })():Promise.resolve();
  const statuses: Record<string,string[]> = {};
  let extraLoadError = false;
  function mark(id:string, status:string) {
    const values = statuses[id] ??= [];
    if (!values.includes(status)) values.push(status);
  }
  const communityRequest = (async()=>{
    for(let offset=0;;offset+=500){
      const {data,error}=await supabase.from("omh_community_rating_summary").select("movie_id,average,rating_count").order("movie_id").range(offset,offset+499);
      if(error){extraLoadError=true;return;}
      for(const row of data??[])if(Number(row.rating_count)>=3&&row.average!=null&&Number.isFinite(Number(row.average)))communityRatings[row.movie_id]=Number(row.average);
      if((data??[]).length<500)return;
    }
  })();
  const statusRequest = user ? Promise.all([
    (async()=>{for(let offset=0;;offset+=500){
      const {data,error}=await supabase.from("watchlist_items").select("movie_id").eq("user_id",user.id).order("movie_id").range(offset,offset+499);
      if(error){extraLoadError=true;return;}
      for(const row of data??[])mark(row.movie_id,"watchlist");
      if((data??[]).length<500)return;
    }})(),
    (async()=>{for(let offset=0;;offset+=500){
      const {data,error}=await supabase.from("omh_diary_entries").select("movie_id").eq("user_id",user.id).order("id").range(offset,offset+499);
      if(error){extraLoadError=true;return;}
      for(const row of data??[])mark(row.movie_id,"watched");
      if((data??[]).length<500)return;
    }})(),
    (async()=>{for(let offset=0;;offset+=500){
      const {data,error}=await supabase.from("omh_collection_titles").select("film_id").eq("kind","catalog").gt("copy_count",0).order("film_id").range(offset,offset+499);
      if(error){extraLoadError=true;return;}
      for(const row of data??[])mark(row.film_id,"owned");
      if((data??[]).length<500)return;
    }})()
  ]) : Promise.resolve();
  // Check only explicitly shared holdings in groups the member currently belongs to.
  // Keep only catalog IDs; no owner identity, private titles, or counts reach the browser.
  const familyRequest = user && !hidden.includes("poster_family") ? (async()=>{
    for(let groupOffset=0;;groupOffset+=100){
      const {data:groups,error}=await supabase.from("family_group_members").select("group_id").eq("user_id",user.id).order("group_id").range(groupOffset,groupOffset+99);
      if(error){extraLoadError=true;return;}
      for(const group of groups??[]){
        for(let offset=0;;offset+=100){
          const {data,error}=await supabase.rpc("omh_family_library_titles",{p_group:group.group_id,p_query:"",p_format:"",p_owner:null,p_offset:offset,p_limit:100,p_exclude_self:true,p_catalog_film:null});
          if(error){extraLoadError=true;break;}
          const rows=(data??[]) as {kind:string;film_id:string;copy_count:number|string}[];
          for(const row of rows)if(row.kind==="catalog"&&Number(row.copy_count)>0)mark(row.film_id,"family");
          if(rows.length<100)break;
        }
      }
      if((groups??[]).length<100)break;
    }
  })() : Promise.resolve();
  // Retrieve the signed-in member's saved ratings.
  // Use the stored score so historical ratings are preserved.

  if (user) {
    const pageSize = 500;

    for (let offset = 0; ; offset += pageSize) {
      const { data: ratings, error } = await supabase
        .from("ratings")
        .select("movie_id, score, would_watch_again")
        .eq("user_id", user.id)
        .order("movie_id", { ascending: true })
        .range(offset, offset + pageSize - 1);

      if (error) {
        console.error(
          "Unable to load personal ratings:",
          error
        );

        personalRatingLoadError = true;
        for(const id of Object.keys(personalRatings))delete personalRatings[id];
        for(const id of Object.keys(statuses))statuses[id]=statuses[id].filter(key=>key!=="rated"&&key!=="rewatch");
        break;
      }

      for (const rating of ratings ?? []) {
        if (
          rating.score != null &&
          Number.isFinite(Number(rating.score))
        ) {
          personalRatings[rating.movie_id] =
            Number(rating.score);
          mark(rating.movie_id,"rated");
          if(rating.would_watch_again===true)mark(rating.movie_id,"rewatch");
        }
      }

      if (!ratings || ratings.length < pageSize) {
        break;
      }
    }
  }

  const [movieData,{awards,failed:awardError},cast]=await Promise.all([movieRequest,awardRequest,castRequest]);
  await Promise.all([communityRequest,statusRequest,familyRequest,externalRequest]);
  movies=movieData as Movie[];
  const awardsByMovie:Record<string,Pick<Award,"organization"|"event_year"|"category"|"result">[]>={};
  for(const a of awards)(awardsByMovie[a.movie_id]??=[]).push({organization:a.organization,event_year:a.event_year,category:a.category,result:a.result});
  return (
    <main className={"omh-movies-page"+(!personalRanking?" omh-browse-catalog":"")}>
      <style>{catalogStyles}</style>
      <div className="container omh-catalog-back" style={{paddingTop:personalRanking?24:8}}><Link href={personalRanking?"/my-movie-house":"/"}>{personalRanking?"← My Movie House":"← Home"}</Link></div>
        <section className="section" id="movies">
          <div className="container">
            <div className="section-heading">
              <div className="eyebrow">
                {personalRanking?"Your personal cinema journey":"Discover, rate and explore"}
              </div>

              <h1 className="omh-page-title">{personalRanking?"My Movie Rankings":"Movie Catalog"}</h1>

              <p>
                {personalRanking?"Your complete movie catalog, ranked from your highest personal score to your lowest. Unrated films follow without a rank. Equal scores are ordered by title, year, then catalog ID. Filters keep your overall ranking numbers.":"Explore the shared film catalog and discover your next movie."}
                {!personalRanking && user && " Your ratings and personal poster icons appear here when available."}
              </p>

              {!movieLoadError && (
                <p className="collection-count">
                  {movies.length}{" "}
                  {movies.length === 1
                    ? "film"
                    : "films"}{" "}
                  in the collection
                </p>
              )}
            </div>

            {personalRanking && user && <nav aria-label="Personal movie tools" className="omh-link-grid" style={{margin:"0 0 18px"}}>{personalRanking?<Link href="/movies">Movie Catalog →</Link>:<Link href="/my-movie-house/rankings">My Movie Rankings →</Link>}{!hidden.includes("discover")&&<Link href="/rankings">Community Rankings →</Link>}<Link href="/my-movie-house/ratings">My Ratings →</Link><Link href="/my-movie-house/collection">My Movie Library →</Link>{!personalRanking&&!hidden.includes("discover")&&!hidden.includes("recommendations")&&<Link href="/discover">Personalized Movie Discovery →</Link>}<Link href="/watchlist">Watchlist →</Link><Link href="/my-movie-house/collection?mode=check">Do I Own It? →</Link></nav>}
            {cast.failed&&<p role="status" className="detail-muted">Cast and crew search may be incomplete. Other search options remain available.</p>}
            {personalRatingLoadError && (
              <p
                className="account-alert account-error"
                role="alert"
              >
                Your personal ratings could not be
                fully loaded. Please refresh the page.
              </p>
            )}

            {extraLoadError && <p role="status">Some ratings or poster indicators could not be loaded.</p>}
            {personalRanking && personalRatingLoadError ? <p role="alert">Rankings are unavailable until all your personal ratings can be loaded.</p> : movieLoadError ? (
              <div
                className="collection-message"
                role="alert"
              >
                <h3>
                  We couldn't load the movie collection.
                </h3>

                <p>
                  Please check the Supabase connection
                  and try again.
                </p>
              </div>
            ) : movies.length === 0 ? (
              <div className="collection-message">
                <h3>
                  Your collection is ready
                  for its first film.
                </h3>

                <p>
                  Movies added to the database
                  will appear here.
                </p>
              </div>
            ) : (
              <MovieCollection
                movies={movies}
                castByMovie={cast.names}
                personalRanking={personalRanking}
                awardsByMovie={awardError?undefined:awardsByMovie}
                personalRatings={personalRatings}
                communityRatings={communityRatings}
                externalRatings={externalRatings}
                tmdbEnabled={tmdbEnabled}
                statuses={statuses}
                showPersonalStatuses={Boolean(user)}
                hiddenIndicatorKeys={hidden.filter(id=>id.startsWith("poster_")).map(id=>id.slice(7))}
                isSignedIn={Boolean(user)}
                personalRatingsUnavailable={personalRatingLoadError}
              />
            )}
            <details className="omh-catalog-rating-note detail-muted"><summary>About community scores</summary><p>Community scores include all member ratings (excluding test accounts) once at least three different members have rated a movie. Individual rating visibility is unchanged. A dash means no qualifying average is available.</p></details>
          </div>
        </section>

    </main>
  );
}

const catalogStyles=`
.omh-browse-catalog #movies.section{padding-top:14px}
.omh-browse-catalog .section-heading{margin-bottom:12px}
.omh-browse-catalog .section-heading>.eyebrow{display:none}
.omh-browse-catalog .section-heading>.omh-page-title{font-size:clamp(30px,4vw,42px);margin:0 0 4px}
.omh-browse-catalog .section-heading{display:block;text-align:left}
.omh-browse-catalog .section-heading>p{margin:4px 0;line-height:1.4;font-size:14px;text-align:left}
/* Compact browse-only toolbar. Expanded filters retain the complete filter grid. */
#omh-page-content .omh-browse-catalog .omh-catalog-filter-panel{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1.35fr) auto;gap:4px 10px;align-items:end;padding:8px 10px!important;margin-bottom:6px}
.omh-browse-catalog .omh-catalog-search-sort{display:contents}
.omh-browse-catalog .omh-catalog-search-field,.omh-browse-catalog .omh-catalog-primary-sort,.omh-browse-catalog .omh-catalog-primary-sort>div{min-width:0}
.omh-browse-catalog .omh-catalog-primary-sort{max-width:none;margin:0}
.omh-browse-catalog .omh-filter-label{font-size:11px;line-height:1.25;margin-bottom:3px}
#omh-page-content .omh-browse-catalog .omh-filter-control{padding:6px 10px;min-height:44px;box-sizing:border-box}
.omh-browse-catalog .omh-filter-search{margin-bottom:0}
.omh-browse-catalog .omh-catalog-advanced{border:0;margin:0;min-width:0}
.omh-browse-catalog .omh-catalog-advanced>summary{padding:10px 8px;min-height:44px;box-sizing:border-box;white-space:nowrap;font-size:13px;line-height:24px}
.omh-browse-catalog .omh-catalog-advanced[open]{grid-column:1/-1;border-top:1px solid var(--border);margin-top:4px}
.omh-browse-catalog .omh-catalog-advanced[open] .omh-catalog-filter-grid{margin-top:0;padding-bottom:6px;gap:8px}
.omh-browse-catalog .omh-filter-footer{grid-column:1/-1;margin:0;gap:6px;min-width:0}
.omh-browse-catalog .omh-filter-footer .collection-count{font-size:12px;line-height:1.35}
.omh-browse-catalog .omh-filter-footer>button{padding:6px 10px;font-size:12px}
.omh-browse-catalog .omh-catalog-result-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:8px 0 12px}
.omh-browse-catalog .omh-catalog-results-title{font-size:clamp(22px,3vw,30px);margin:0}
.omh-browse-catalog .omh-catalog-legend{margin:0;padding:0;border:0;background:none;max-width:100%;font-size:12px}
.omh-browse-catalog .omh-catalog-legend[open]{flex-basis:100%}
.omh-browse-catalog .omh-catalog-legend>summary{padding:8px 0;min-height:44px;display:list-item}
.omh-catalog-rating-note{margin-top:20px}
.omh-catalog-rating-note>summary{cursor:pointer}
@media(max-width:650px){#omh-page-content .omh-browse-catalog .omh-catalog-filter-panel{grid-template-columns:minmax(0,1fr) auto;gap:4px 6px}.omh-browse-catalog .omh-catalog-search-field{grid-column:1/-1}.omh-browse-catalog .omh-catalog-result-heading{gap:4px}.omh-browse-catalog .omh-catalog-legend>summary{font-size:11px}.omh-browse-catalog .section-heading>p{font-size:13px}}
html[data-omh-view=mobile] #omh-page-content .omh-browse-catalog .omh-catalog-filter-panel{grid-template-columns:minmax(0,1fr) auto;gap:4px 6px}
html[data-omh-view=mobile] .omh-browse-catalog .omh-catalog-search-field{grid-column:1/-1}
html[data-omh-view=mobile] #omh-page-content .omh-browse-catalog .omh-catalog-filter-panel{padding:8px 10px!important}
@media(max-width:750px){html:not([data-omh-view=desktop]) #omh-page-content .omh-browse-catalog .omh-catalog-filter-panel{padding:8px 10px!important}}
`;
