
import CatalogImage from "../../components/catalog-image";
import Link from "next/link";
import CommonsCredit from "../../components/commons-credit";
import {cache} from "react";
import type {Metadata} from "next";
import {cleanDescription,imageUrl,publicMetadata,jsonLd,SITE_ORIGIN,uuidPattern} from "../../lib/seo";
import {loadAwards,awardOrganization} from "../../lib/awards";
import { notFound } from "next/navigation";
import {
  getMovieById,
  getMovieCast,
  getMovieRatingSummary,
} from "../../lib/movies";
import { createClient } from "../../lib/supabase/server";
import {tmdbRating,tmdbPublicReady} from "../../lib/tmdb";
import {featureVisible} from "../../lib/feature-preferences";
import {getHiddenFeatures} from "../../lib/feature-preferences-server";
import WatchlistToggle from "../../components/watchlist-toggle";
import {
  addToFamilyWatchlist,
  removeFromFamilyWatchlist,
} from "../../families/actions";
import RatingForm from "./RatingForm";
import MovieOwnership from "./MovieOwnership";
import { saveRating } from "./actions";

type MoviePageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ rating?: string; from?: string; diary?: string }>;
};

const movieById=cache(getMovieById);
export async function generateMetadata({params}:MoviePageProps):Promise<Metadata>{
 const {id}=await params;if(!uuidPattern.test(id))return {title:"Film not found",robots:{index:false,follow:false}};
 const movie=await movieById(id);if(!movie)return {title:"Film not found",robots:{index:false,follow:false}};
 const title=movie.title+(movie.release_year?" ("+movie.release_year+")":"");
 return publicMetadata(title,cleanDescription(movie.synopsis,"Discover "+title+" at Our Movie House."),"/movies/"+id,imageUrl(movie.poster_url));
}
export default async function MoviePage({
  params,
  searchParams,
}: MoviePageProps) {
  const { id } = await params;
  const { rating, from, diary } = await searchParams;

  if(!uuidPattern.test(id))notFound();
  const [movie, supabase] = await Promise.all([movieById(id), createClient()]);
  if (!movie) notFound();

  // Public data and authenticated member lookup are independent.
  const [[credits, ratingSummary], {awards,failed:awardsFailed}, {data:{user}}, suggestionCredit] = await Promise.all([
    Promise.all([getMovieCast(movie.movie_id), getMovieRatingSummary(movie.id)]),
    loadAwards(movie.id),
    supabase.auth.getUser(),
    supabase.rpc("omh_classic_movie_credit",{p_movie:movie.id}),
  ]);

  const externalRating=tmdbPublicReady()&&movie.tmdb_id?await tmdbRating(Number(movie.tmdb_id)):null;
  const hidden = await getHiddenFeatures(user);
  // Member-specific queries remain scoped to the authenticated session.
  const [ratingResult, watchlistResult, membershipsResult, familyItemsResult] = user
    ? await Promise.all([
        supabase.from("ratings").select(`
          score,
          story_score,
          performances_score,
          direction_visuals_score,
          dialogue_writing_score,
          themes_timelessness_score,
          overall_impression_score,
          would_watch_again
        `).eq("movie_id",movie.id).eq("user_id",user.id).maybeSingle(),
        supabase.from("watchlist_items").select("id").eq("user_id",user.id).eq("movie_id",movie.id).maybeSingle(),
        supabase.from("family_group_members").select("group_id, family_group:family_groups!family_group_members_group_id_fkey(id, name)").eq("user_id",user.id),
        supabase.from("family_group_watchlist_items").select("group_id").eq("movie_id",movie.id),
      ])
    : [{data:null,error:null},{data:null},{data:null,error:null},{data:null}] as const;
  const {data:existingRating,error:ratingError}=ratingResult;
  const isInWatchlist=Boolean(watchlistResult.data);
  const familyGroups: {id:string;name:string}[] = (membershipsResult.data??[]).flatMap((membership: any)=>{
    const group=Array.isArray(membership.family_group)?membership.family_group[0]:membership.family_group;
    return group?[{id:group.id,name:group.name}]:[];
  });
  const savedFamilyGroupIds=new Set((familyItemsResult.data??[]).map((item:{group_id:string})=>item.group_id));

  const familyRatings = await Promise.all(familyGroups.map(async group => {
    const { data: members, error: memberError } = await supabase
      .from("family_group_members").select("user_id").eq("group_id", group.id);
    if (memberError || !members?.some(m => m.user_id === user?.id)) return { ...group, error: true, total: 0, scores: [] as { name: string; score: number }[] };
    const scores: { name: string; score: number }[] = [];
    const ids = members.map(m => m.user_id);
    for (let i = 0; i < ids.length; i += 100) {
      const { data, error } = await supabase.from("ratings")
        .select("score, profile:profiles!ratings_user_id_fkey(display_name)")
        .eq("movie_id", movie.id).in("user_id", ids.slice(i, i + 100));
      if (error) return { ...group, error: true, total: ids.length, scores: [] as typeof scores };
      for (const row of data ?? []) {
        if (row.score == null || !Number.isFinite(Number(row.score))) continue;
        const profile = Array.isArray(row.profile) ? row.profile[0] : row.profile;
        scores.push({ name: profile?.display_name ?? "Member", score: Number(row.score) });
      }
    }
    return { ...group, error: false, total: ids.length, scores };
  }));

  const awardGroups=[...new Set(awards.map(a=>a.organization+"|"+a.event_year))];
  const genres = [movie.genre_1, movie.genre_2]
    .filter(Boolean)
    .join(" / ");

  return (
    <main className="movie-detail-page omh-film-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd({"@context":"https://schema.org","@type":"Movie",name:movie.title,url:SITE_ORIGIN+"/movies/"+id,description:cleanDescription(movie.synopsis,"Discover "+movie.title+" at Our Movie House."),...(movie.release_year?{datePublished:String(movie.release_year)}:{}),...(movie.runtime_minutes>0?{duration:"PT"+movie.runtime_minutes+"M"}:{}),...(imageUrl(movie.poster_url)?{image:imageUrl(movie.poster_url)}:{}),genre:[movie.genre_1,movie.genre_2].filter(Boolean)})}}/>
      <div className="container">
        <Link href={from==="timeline"?"/timeline":"/movies"} className="back-link">
          {from==="timeline"?"← Back to Cinema Timeline":"← Back to the movie collection"}
        </Link>

        <section className="movie-detail omh-detail-hero">

          {/* Movie poster */}

          <div className="movie-detail-poster">
            {movie.poster_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <CatalogImage
                src={movie.poster_url}
                loading="eager"
                fetchPriority="high"
                alt={`${movie.title} poster`}
              />
            ) : (
              <div className="poster-placeholder">
                <span>OUR MOVIE HOUSE</span>
                <strong>{movie.title}</strong>
                {movie.release_year && (
                  <small>{movie.release_year}</small>
                )}
              </div>
            )}
          </div>

          <div className="movie-detail-info">
            <CommonsCredit credit={movie.commons_image_credit} url={movie.poster_url}/>

            {/* Movie title and basic information */}

            <div className="eyebrow">
              From the Our Movie House collection
            </div>

            <h1>{movie.title}</h1>
            {!suggestionCredit.error&&typeof suggestionCredit.data==="string"&&suggestionCredit.data&&<p className="detail-muted">{suggestionCredit.data}</p>}

            <p className="movie-detail-year">
              {movie.release_year ?? "Release year unknown"}

              {movie.runtime_minutes
                ? ` · ${movie.runtime_minutes} minutes`
                : ""}

              {movie["film_type_color_b&w"]
                ? ` · ${movie["film_type_color_b&w"]}`
                : ""}
            </p>

            {genres && (
              <p className="movie-detail-genres">
                {genres}
              </p>
            )}

            {awards.length>0&&<p><a href="#awards" style={{color:"var(--burgundy)",fontWeight:700}}>🏆 {awards.filter(a=>a.result==="Won").length} recorded wins · {awards.filter(a=>a.result==="Nominated").length} other nominations</a></p>}
            {movie.wikidata_id&&<p className="detail-muted">Selected metadata: <a href={"https://www.wikidata.org/wiki/"+movie.wikidata_id} target="_blank" rel="noopener noreferrer">Wikidata ({movie.wikidata_id}) ↗</a></p>}
            {movie.tmdb_id&&<p className="detail-muted">Selected metadata from <a href={"https://www.themoviedb.org/movie/"+movie.tmdb_id} target="_blank" rel="noopener noreferrer">TMDB</a> · <Link href="/about">Data credits</Link></p>}
            {/* Community and external ratings */}

            <div className="movie-detail-rating omh-film-rating-summary">
              <div>
                <span className="detail-label">
                  Community rating
                </span>

                <strong>
                  {ratingSummary.failed ? "Temporarily unavailable" : ratingSummary.average === null
                    ? "Not enough ratings"
                    : `${ratingSummary.average.toFixed(2)} / 10`}
                </strong>

                <small>
                  {ratingSummary.failed ? "Please try again." : ratingSummary.average===null ? "Requires ratings from 3 different members." : `${ratingSummary.count} member ratings`}
                </small>
              </div>

              <div>
                <span className="detail-label">
                  TMDB
                </span>

                <strong>
                  {externalRating?externalRating.average.toFixed(2)+" / 10":tmdbPublicReady()?"Not available":"Coming soon"}
                </strong>
                {externalRating&&<small><a href={"https://www.themoviedb.org/movie/"+movie.tmdb_id} target="_blank" rel="noopener noreferrer">{externalRating.count.toLocaleString("en-US")} TMDB votes</a></small>}
              </div>
            </div>

            
            {movie.central_message&&<p className="omh-film-message">{movie.central_message}</p>}
            <div className="omh-film-primary-actions" aria-label="Quick movie actions"><a className="button-primary" href="#personal-rating">{user?(existingRating?"My rating":"Rate this movie"):"Sign in to rate"}</a><a className="button-secondary" href="#movie-watchlist">Watchlist</a>{user&&<Link className="button-secondary" href={"/messages?movie="+movie.id}>Share</Link>}</div>
            {user&&<MovieOwnership supabase={supabase} userId={user.id} movieId={movie.id} groups={familyGroups} membershipError={Boolean(membershipsResult.error)}/>}
            {user&&<details className="omh-film-next-details omh-film-extra-actions"><summary>More movie tools</summary><div className="omh-link-grid"><Link href={"/my-movie-house/collection?mode=check&film="+movie.id+"#ownership-results"}>Check or manage ownership →</Link>{featureVisible("/my-movie-house/library",hidden)&&<><Link href={"/my-movie-house/library?movie="+movie.id+"#diary"}>Log a viewing →</Link><Link href={"/my-movie-house/library?movie="+movie.id+"#lists"}>Add to a personal list →</Link></>}{featureVisible("/recommendations",hidden)&&<Link href={"/recommendations?movie="+movie.id+"#recommend-send"}>Recommend to a friend →</Link>}<Link href={"/messages/family?movie="+movie.id}>Share with Family →</Link>{featureVisible("/events",hidden)&&<Link href={"/events?movie="+movie.id+"#event-plan"}>Plan a movie night →</Link>}{featureVisible("/compare",hidden)&&<Link href={"/compare?a="+movie.id}>Compare with another film →</Link>}</div><p className="detail-muted"><Link href="/profile#rating-privacy">Manage individual rating visibility</Link></p></details>}
            <details className="omh-film-next-details omh-film-section-index"><summary>Jump to a section</summary><nav className="omh-detail-nav" aria-label="Movie sections"><a href="#about-film">About the film</a><a href="#my-film">Ratings &amp; library</a><a href="#awards">Awards</a><a href="#cast">Cast &amp; crew</a>{user&&<Link href={"/report/"+movie.id}>Report an issue</Link>}</nav></details>
          </div>
        </section>
        <div className="omh-film-body">
          <section id="about-film" className="omh-editorial">
            <div className="eyebrow">The story behind the screen</div>
            {/* Movie synopsis */}

            {movie.synopsis && (
              <div className="detail-section">
                <h2>About the Film</h2>

                <p className="detail-prose">
                  {movie.synopsis}
                </p>
              </div>
            )}

            {/* Setting, themes, and central message */}

            {(movie.setting ||
              movie.major_themes ||
              movie.central_message) && (
              <div className="detail-section">
                <h2>Inside the Story</h2>

                {movie.setting && (
                  <p>
                    <strong>Setting:</strong>{" "}
                    {movie.setting}
                  </p>
                )}

                {movie.major_themes && (
                  <p>
                    <strong>Major themes:</strong>{" "}
                    {movie.major_themes}
                  </p>
                )}

                {movie.central_message && (
                  <p>
                    <strong>Central message:</strong>{" "}
                    {movie.central_message}
                  </p>
                )}
              </div>
            )}

            {/* Production information */}

            {(movie.production_studio ||
              movie.mpaa_rating) && (
              <div className="detail-section">
                <h2>Production</h2>

                {movie.production_studio && (
                  <p>
                    <strong>Studio:</strong>{" "}
                    {movie.production_studio}
                  </p>
                )}

                {movie.mpaa_rating && (
                  <p>
                    <strong>MPAA rating:</strong>{" "}
                    {movie.mpaa_rating}
                  </p>
                )}
              </div>
            )}

            {/* Director's intent */}

            {movie.directors_intent && (
              <div className="detail-section">
                <h2>Director's Intent</h2>

                <p className="detail-prose">
                  {movie.directors_intent}
                </p>
              </div>
            )}

            {/* Interesting facts */}

            {movie.three_interesting_facts && (
              <div className="detail-section">
                <h2>Interesting Facts</h2>

                <p className="detail-prose">
                  {movie.three_interesting_facts}
                </p>
              </div>
            )}

          </section>
          <section id="my-film" className="omh-film-tools">
            <div className="eyebrow">Your Movie House</div><h2>Rate, watch &amp; collect</h2>
            {familyRatings.length > 0 && (
              <section className="family-movie-control">
                <h2>My Family Ratings</h2><p className="detail-muted">Each group is calculated separately using current members’ ratings that are visible to you, including your own. Unshared ratings are excluded.</p>
                {familyRatings.map(group => (
                  <div key={group.id} style={{ padding: "14px 0", borderTop: "1px solid var(--border)" }}>
                    <Link href={"/families/" + group.id} style={{ fontWeight: 700 }}>{group.name}</Link>
                    {group.error ? <p>Family ratings unavailable.</p> : (
                      <>
                        <div style={{ color: "var(--burgundy)", fontSize: 24, fontWeight: 700 }}>
                          {group.scores.length ? (group.scores.reduce((sum, r) => sum + r.score, 0) / group.scores.length).toFixed(3) + " / 10" : "Not rated yet"}
                        </div>
                        <p>{group.scores.length} visible ratings · {group.total} group members</p>
                        {group.scores.length > 0 && <details style={{ marginTop: 8 }}>
                          <summary style={{ cursor: "pointer" }}>Compare member ratings</summary>
                          {group.scores.map((r, i) => <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "5px 0" }}><span>{r.name}</span><strong>{r.score.toFixed(3)}</strong></div>)}
                        </details>}
                      </>
                    )}
                  </div>
                ))}
              </section>
            )}

            {/* Rating saved confirmation */}

            {user && rating === "saved" && (
              <div
                id="rating-saved"
                className="rating-success"
                role="status"
              >
                ✓ Your rating has been saved successfully! <Link href="/my-movie-house/rankings">See my updated rankings →</Link>{diary==="saved"&&<p>Your viewing was recorded in <Link href="/my-movie-house/library#diary">My Movie Diary →</Link></p>}{diary==="error"&&<p role="alert">Your rating was saved, but the viewing could not be logged. <Link href={"/my-movie-house/library?movie="+movie.id+"#diary"}>Log it in your diary →</Link></p>}
              </div>
            )}

            {/* Personal movie rating form */}

            {user ? (
              ratingError ? (
                <p id="personal-rating" role="alert">
                  Unable to load your rating.
                  Please refresh the page.
                </p>
              ) : (
                <RatingForm
                  key={`${movie.id}-${user.id}`}
                  movieId={movie.id}
                  existingRating={existingRating}
                  saveRating={saveRating}
                  fromTimeline={from==="timeline"}
                />
              )
            ) : (
              <section id="personal-rating" className="detail-section">
                <h2>Rate This Movie</h2>

                <p>
                  Join the Our Movie House community
                  and share your rating.
                </p>

                <Link
                  href={"/login?next="+encodeURIComponent("/movies/"+movie.id+(from==="timeline"?"?from=timeline":"")+"#personal-rating")}
                  className="button-primary"
                >
                  Sign in to Rate This Movie
                </Link>
              </section>
            )}


            {typeof movie.trailer_url==="string"&&/^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/.test(movie.trailer_url)&&<section className="detail-section"><h2>Movie Trailer</h2><a className="button-secondary" href={movie.trailer_url} target="_blank" rel="noopener noreferrer">Watch trailer on YouTube ↗</a><p className="detail-muted">External video; availability may change.</p></section>}<section className="detail-section"><h2>Where to Watch</h2><p>Check current US streaming, rental and purchase options. Confirm the title and release year on the provider's site.</p><a className="button-secondary" href={"https://www.justwatch.com/us/search?q="+encodeURIComponent(movie.title)} target="_blank" rel="noopener noreferrer">Find on JustWatch ↗</a><p className="detail-muted">External streaming guide; availability changes by region and date.</p></section>

            {/* Personal watchlist */}

            <div id="movie-watchlist" className="movie-watchlist-control">
              {user ? (
                <WatchlistToggle key={`${movie.id}-${user.id}-${isInWatchlist}`} movieId={movie.id} saved={isInWatchlist}/>
              ) : (
                <Link
                  href="/login"
                  className="button-primary"
                >
                  Sign in to add to your watchlist
                </Link>
              )}
            </div>

            {/* Family watchlists */}

            {user && (
              <section className="family-movie-control">
                <h2 id="family-watchlists">Add to a Family Watchlist</h2>

                {familyGroups.length === 0 ? (
                  <p>
                    <Link href="/families">
                      Create a family group
                    </Link>{" "}
                    to start a shared movie list.
                  </p>
                ) : (
                  <div className="family-movie-actions">
                    {familyGroups.map((group) => (
                      <div
                        className="family-movie-action"
                        key={group.id}
                      >
                        <span>{group.name}</span>

                        {savedFamilyGroupIds.has(group.id) ? (
                          <form action={removeFromFamilyWatchlist}>
                            <input
                              type="hidden"
                              name="groupId"
                              value={group.id}
                            />

                            <input
                              type="hidden"
                              name="movieId"
                              value={movie.id}
                            />

                            <button
                              type="submit"
                              className="button-secondary"
                            >
                              Saved — Remove
                            </button>
                          </form>
                        ) : (
                          <form action={addToFamilyWatchlist}>
                            <input
                              type="hidden"
                              name="groupId"
                              value={group.id}
                            />

                            <input
                              type="hidden"
                              name="movieId"
                              value={movie.id}
                            />

                            <button
                              type="submit"
                              className="button-primary"
                            >
                              ＋ Add
                            </button>
                          </form>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}


          </section>
        </div>

        <section className="detail-section omh-editorial" id="awards"><h2>Awards &amp; Recognition</h2><p className="detail-muted">Recorded awards in our collection; historical coverage is still being expanded.</p>{awardsFailed?<p>Awards temporarily unavailable.</p>:!awards.length?<p>No award records added yet.</p>:awardGroups.map(key=>{const rows=awards.filter(a=>a.organization+"|"+a.event_year===key);return <details key={key} style={{padding:"12px 0",borderBottom:"1px solid var(--border)"}}><summary style={{cursor:"pointer",fontWeight:700}}>{awardOrganization(rows[0].organization)} — {rows[0].event_year} · {rows.filter(a=>a.result==="Won").length} wins · {rows.filter(a=>a.result==="Nominated").length} other nominations</summary>{rows.map(a=><p key={a.id} style={{margin:"8px 0"}}><strong>{a.result==="Won"?"🏆 Won":a.result}</strong> — {a.category}{a.recipient?" · "+a.recipient:""}</p>)}</details>})}</section>
        {user&&featureVisible("/discover",hidden)&&<section className="detail-section omh-editorial"><h2>Discover More Movies Like This</h2><p>Find other films in the collection with similar genres that you have not yet rated or logged.</p><Link href={"/discover?movie="+movie.id+"#related-movies"} className="button-secondary">Discover related movies →</Link></section>}
        {/* Cast and crew */}

        <section className="detail-section cast-section omh-editorial" id="cast">
          <div className="eyebrow">
            The People Behind the Picture
          </div>

          <h2>Cast &amp; Crew</h2>

          {credits.length === 0 ? (
            <p className="detail-muted">
              Cast and crew information will appear
              here as it is added to the collection.
            </p>
          ) : (
            <div className="credits-grid">
              {credits.map((credit, index) => {
                const person = (Array.isArray(credit.people) ? credit.people[0] : credit.people) ?? null;

                return (
                  <article
                    className="credit-card"
                    key={`${credit.credit_type}-${person?.name ?? index}-${index}`}
                  >
                    {person?.photo_url && <CatalogImage className="omh-credit-photo omh-person-photo" data-person-id={person.id} src={person.photo_url} alt="" loading="lazy"/>}
                    <div className="credit-person-name">
                      {person?.id ? <Link href={"/people/" + person.id} style={{textDecoration:"underline",textUnderlineOffset:3}}>{person.name}</Link> : person?.name ?? "Unknown person"}
                    </div>

                    <div className="credit-role">
                      {credit.credit_type}
                    </div>

                    {credit.role_importance && (
                      <div className="credit-detail">
                        {credit.role_importance}
                      </div>
                    )}

                    {credit.character_name && (
                      <div className="credit-detail">
                        as {credit.character_name}
                      </div>
                    )}

                    {person?.birth_year && (
                      <div className="credit-years">
                        {person.birth_year}

                        {person.death_year
                          ? `–${person.death_year}`
                          : ""}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
