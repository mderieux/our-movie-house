import Link from "next/link";
import {featureVisible} from "../../lib/feature-preferences";
import {getHiddenFeatures} from "../../lib/feature-preferences-server";
import MemberAvatar from "../../components/member-avatar";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";

type Film = { title: string; release_year: number | null; genre_1: string | null; genre_2: string | null };
type Rated = { movie_id: string; score: number; movie: Film | null };
type SharedTitle={kind:string;film_id:string;title:string;release_year:number|null;formats:string[]};
export default async function MemberPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{watchPage?:string;collectionPage?:string}>}) {
  const {id}=await params;
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect("/login");
  if(id===user.id) redirect("/profile");
  const [identity,details,friendship]=await Promise.all([
    supabase.from("profiles").select("id,display_name").eq("id",id).maybeSingle(),
    supabase.rpc("get_shared_profile",{p_target:id}).maybeSingle().overrideTypes<{ id: string; display_name: string; avatar_url: string | null; bio: string | null; profile_visibility: string }, { merge: false }>(),
    supabase.from("friendships").select("id").eq("user_low_id",[user.id,id].sort()[0]).eq("user_high_id",[user.id,id].sort()[1]).maybeSingle()
  ]);
  if(!identity.data) notFound();
  const friend=Boolean(friendship.data);
  const query=await searchParams;
  const pageNumber=(value:string|undefined)=>Math.max(1,Math.min(10000,Math.floor(Number(value)||1)));
  const watchPage=pageNumber(query.watchPage),collectionPage=pageNumber(query.collectionPage),size=50;
  const sharing=friend?await supabase.rpc("omh_friend_library_preferences",{p_target:id}).maybeSingle().overrideTypes<{share_watchlist:boolean;share_collection:boolean},{merge:false}>():null;
  const [sharedWatchlist,sharedCollection]=await Promise.all([sharing?.data?.share_watchlist?supabase.rpc("omh_friend_library_titles",{p_target:id,p_kind:"watchlist",p_offset:(watchPage-1)*size,p_limit:size+1}):Promise.resolve({data:[],error:null}),sharing?.data?.share_collection?supabase.rpc("omh_friend_library_titles",{p_target:id,p_kind:"collection",p_offset:(collectionPage-1)*size,p_limit:size+1}):Promise.resolve({data:[],error:null})]);
  const libraryLink=(kind:"watchlist"|"collection",page:number)=>"/members/"+id+"?"+new URLSearchParams({watchPage:String(kind==="watchlist"?page:watchPage),collectionPage:String(kind==="collection"?page:collectionPage)})+"#shared-"+kind;
  const hidden=await getHiddenFeatures(user);
  const recommendVisible=featureVisible("/recommendations",hidden),eventsVisible=featureVisible("/events",hidden),together=friend&&(recommendVisible||eventsVisible);
  const profile=details.data;
  const name=identity.data.display_name;
  async function loadRatings(target:string) {
    const rows:Rated[]=[];
    for(let offset=0;;offset+=500){
      const {data,error}=await supabase.from("ratings").select("movie_id,score,movie:movies!ratings_movie_id_fkey(title,release_year,genre_1,genre_2)").eq("user_id",target).order("movie_id").range(offset,offset+499);
      if(error) return {rows:[] as Rated[],error:true};
      for(const r of data??[]){
        if(r.score==null||!Number.isFinite(Number(r.score))) continue;
        const movie=Array.isArray(r.movie)?r.movie[0]:r.movie;
        rows.push({movie_id:r.movie_id,score:Number(r.score),movie:movie??null});
      }
      if(!data||data.length<500) break;
    }
    return {rows,error:false};
  }
  const [their,mine,mutual,movies]=await Promise.all([
    loadRatings(id),
    loadRatings(user.id),
    profile?supabase.rpc("get_shared_mutual_friends",{p_target:id}):Promise.resolve({data:[],error:null}),
    together?supabase.from("movies").select("id,title,release_year").order("title").limit(1000):Promise.resolve({data:[],error:null})
  ]);
  const mutualFriends = Array.isArray(mutual.data) ? mutual.data.filter((row: unknown): row is { id: string; display_name: string } => {
    if (!row || typeof row !== "object") return false;
    const candidate = row as Record<string, unknown>;
    return typeof candidate.id === "string" && typeof candidate.display_name === "string";
  }) : [];
  const ranked=[...their.rows].sort((a,b)=>b.score-a.score||(a.movie?.title??"").localeCompare(b.movie?.title??""));
  const mineById=new Map(mine.rows.map(r=>[r.movie_id,r.score]));
  const common=ranked.filter(r=>mineById.has(r.movie_id));
  // The ratings RLS policy, not profile visibility, determines visible scores.
  const comparisons=common.filter(r=>r.score>=1&&r.score<=10&&mineById.get(r.movie_id)!>=1&&mineById.get(r.movie_id)!<=10).map(r=>({...r,gap:Math.abs(r.score-mineById.get(r.movie_id)!)}));
  const meanGap=comparisons.length?comparisons.reduce((sum,r)=>sum+r.gap,0)/comparisons.length:null;
  const compatibility=comparisons.length>=5&&meanGap!==null?Math.round(100*(1-meanGap/9)):null;
  const sharedFavorites=comparisons.filter(r=>r.score>=8&&mineById.get(r.movie_id)!>=8).sort((a,b)=>Math.min(b.score,mineById.get(b.movie_id)!)-Math.min(a.score,mineById.get(a.movie_id)!)||a.movie_id.localeCompare(b.movie_id)).slice(0,5);
  const average=ranked.length?ranked.reduce((sum,r)=>sum+r.score,0)/ranked.length:null;
  const genres=new Map<string,number>();
  for(const r of ranked) for(const genre of new Set([r.movie?.genre_1,r.movie?.genre_2])) if(genre) genres.set(genre,(genres.get(genre)??0)+1);
  const topGenre=[...genres].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0]??"—";
  return <main className="account-page omh-shared-profile-page"><div className="account-shell">
    <Link href="/friends" className="back-link">← Back to My Friends</Link>
    <section className="account-card" style={{marginBottom:24}}>
      <div className="omh-shared-profile-heading" style={{display:"flex",alignItems:"center",gap:16}}>
        <div className="friend-avatar" style={{width:72,height:72,flexShrink:0}}><MemberAvatar src={profile?.avatar_url} name={name}/></div>
        <div><div className="eyebrow">{friend?"Your friend":"Our Movie House member"}</div><h1>{name}</h1></div>
      </div>
      {profile?.bio && <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",marginTop:16}}>{profile.bio}</p>}
      {!profile && <p style={{marginTop:16}}>{details.error?"Profile details are temporarily unavailable.":"This member has chosen not to share their profile details with you."}</p>}
    </section>
    <nav className="omh-mobile-community-jumps" aria-label="Member profile sections">{together&&<a href="#member-together">Watch together</a>}<a href="#member-stats">Statistics</a><a href="#member-compare">Compare ratings</a>{profile&&<a href="#member-mutual">Mutual friends</a>}</nav>{together && <section id="member-together" className="account-card" style={{marginBottom:24}}>
      <h2>Watch movies together</h2>
      {movies.error ? <p>Unable to load movies.</p>:movies.data?.length ? <form method="get" action={recommendVisible?"/recommendations":"/events"} className="account-form">
        <input type="hidden" name="friend" value={id}/>
        <label htmlFor="friendMovie">Choose a movie</label>
        <select id="friendMovie" name="movie" required defaultValue=""><option value="" disabled>Select a movie</option>{movies.data.map(m=><option value={m.id} key={m.id}>{m.title} {m.release_year?"("+m.release_year+")":""}</option>)}</select>
        <div style={{display:"flex",flexWrap:"wrap",gap:10}}>{recommendVisible&&<button className="button-primary" type="submit" formAction="/recommendations">Recommend a Movie</button>}{eventsVisible&&<button className="button-secondary" type="submit" formAction="/events">Plan a Movie Night</button>}</div>
      </form>:<Link href="/movies" className="button-primary">Explore movies</Link>}
    </section>}
    <section id="member-stats" className="account-card" style={{marginBottom:24}}>
        <h2>Movie Statistics</h2>
        {their.error?<p role="alert">Ratings could not be loaded.</p>:<>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:12,margin:"20px 0"}}>
            {[[String(ranked.length),"Movies rated"],[average===null?"—":average.toFixed(3),"Average rating"],[topGenre,"Most rated genre"],[mine.error?"—":String(common.length),"Movies both rated"]].map(([value,label])=><div key={label} style={{padding:12,border:"1px solid var(--border)",borderRadius:4}}><span className="detail-label">{label}</span><strong style={{display:"block",fontSize:20,color:"var(--burgundy)"}}>{value}</strong></div>)}
          </div>
          <h3>Highest-Rated Movies</h3>
          {!ranked.length&&<p>No ratings are shared with you, or this member has not rated any movies.</p>}
          {ranked.slice(0,5).map(r=><Link href={"/movies/"+r.movie_id} key={r.movie_id} style={{display:"flex",justifyContent:"space-between",gap:12,padding:"12px 0",borderBottom:"1px solid var(--border)"}}><span>{r.movie?.title??"Movie"} {r.movie?.release_year?"("+r.movie.release_year+")":""}</span><strong style={{color:"var(--burgundy)"}}>{r.score.toFixed(3)}</strong></Link>)}
          {ranked.length>0&&<details style={{marginTop:16}}><summary style={{cursor:"pointer",fontWeight:700}}>View all {ranked.length} movie ratings</summary>{ranked.map(r=><Link key={r.movie_id} href={"/movies/"+r.movie_id} style={{display:"flex",justifyContent:"space-between",gap:12,padding:"10px 0",borderBottom:"1px solid var(--border)"}}><span>{r.movie?.title??"Movie"} {r.movie?.release_year??""}</span><strong>{r.score.toFixed(3)}</strong></Link>)}</details>}
        </>}
      </section>
      {friend&&sharing?.error&&<p role="status">Shared libraries are temporarily unavailable.</p>}
      {friend&&([["watchlist",sharing?.data?.share_watchlist,sharedWatchlist,watchPage,"Shared Watchlist"],["collection",sharing?.data?.share_collection,sharedCollection,collectionPage,"Shared Movie Collection"]] as const).map(([kind,enabled,result,page,label])=>{
        if(!enabled)return null;
        const rows=(result.data??[]) as SharedTitle[];
        return <section key={kind} id={"shared-"+kind} className="account-card" style={{marginBottom:24}}><h2>{label}</h2><p className="detail-muted">This member has chosen to share with accepted friends.</p>{result.error?<p role="alert">Unable to load shared titles.</p>:!rows.length?<p>No titles on this page.</p>:<div>{rows.slice(0,size).map(row=><div className="omh-list-row" key={row.kind+row.film_id}><span>{row.kind==="catalog"?<Link href={"/movies/"+row.film_id}>{row.title}</Link>:row.title} {row.release_year?"("+row.release_year+")":""}</span>{kind==="collection"&&row.formats?.length>0&&<span className="detail-muted">{row.formats.join(", ")}</span>}</div>)}</div>}<nav className="omh-admin-actions" aria-label={label+" pages"}>{page>1&&<Link href={libraryLink(kind,page-1)}>Previous</Link>}<span>Page {page}</span>{rows.length>size&&<Link href={libraryLink(kind,page+1)}>Next</Link>}</nav></section>;
      })}
      <section id="member-compare" className="account-card" style={{marginBottom:24}}>
        <h2>Compare Your Movie Ratings</h2>
        {!their.error&&!mine.error&&<div className="omh-taste-panel"><div className="detail-label">Movie taste compatibility</div>{compatibility===null?<p>At least five comparable ratings are needed for a compatibility score. You currently have {comparisons.length}.</p>:<><strong className="omh-taste-score">{compatibility}%</strong><meter min={0} max={100} value={compatibility} aria-label="Rating agreement"/><p>Based on {comparisons.length} films you both rated. Average score difference: {meanGap!.toFixed(3)} points.</p><p className="detail-muted">Agreement is calculated as 100 × (1 − average absolute rating difference ÷ 9). This is rating agreement, not a prediction of your relationship.</p></>}
        {sharedFavorites.length>0&&<><h3>Shared favorites</h3>{sharedFavorites.map(r=><div key={r.movie_id} className="omh-list-row"><Link href={"/movies/"+r.movie_id}>{r.movie?.title??"Movie"}</Link><span>{mineById.get(r.movie_id)!.toFixed(3)} / {r.score.toFixed(3)}</span>{friend&&eventsVisible&&<Link href={"/events?"+new URLSearchParams({movie:r.movie_id,friend:id})+"#event-plan"}>Watch together →</Link>}</div>)}</>}</div>}
        {their.error||mine.error?<p>Comparison unavailable.</p>:!common.length?<p>No shared ratings are available for comparison.</p>:<div className="omh-member-comparison" role="region" aria-label="Shared movie rating comparison" tabIndex={0} style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",textAlign:"left"}}><thead><tr><th style={{padding:10}}>Movie</th><th style={{padding:10}}>Your rating</th><th style={{padding:10}}>{name}'s rating</th></tr></thead><tbody>{common.map(r=><tr key={r.movie_id} style={{borderTop:"1px solid var(--border)"}}><td style={{padding:10}}><Link href={"/movies/"+r.movie_id}>{r.movie?.title??"Movie"}</Link></td><td style={{padding:10}}>{mineById.get(r.movie_id)?.toFixed(3)}</td><td style={{padding:10}}>{r.score.toFixed(3)}</td></tr>)}</tbody></table></div>}
      </section>
      {profile&&<section id="member-mutual" className="account-card"><h2>Mutual Friends</h2>{mutual.error?<p>Unable to load mutual friends.</p>:!mutualFriends.length?<p>No shared mutual friends to display.</p>:mutualFriends.map((p:{id:string;display_name:string})=><p key={p.id}><Link href={"/members/"+p.id} style={{textDecoration:"underline"}}>{p.display_name}</Link></p>)}</section>}
  </div></main>;
}
