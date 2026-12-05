import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient,getRenderUser} from "../lib/supabase/server";
import {loadLibrary,loadOwnRatings,type LibraryMovie} from "../lib/library";
import CatalogImage from "../components/catalog-image";
import {loadCinemaCredits,cinemaRole} from "../lib/person-credits";
import {getHiddenFeatures} from "../lib/feature-preferences-server";
import {featureVisible} from "../lib/feature-preferences";
import {uuidPattern} from "../lib/seo";

export const metadata={title:"Movie Discovery | Our Movie House",robots:{index:false,follow:false}};
type Pick={film:LibraryMovie;reason:string};
const genres=(m:LibraryMovie)=>[...new Set([m.genre_1,m.genre_2].filter((g):g is string=>typeof g==="string"&&g.trim().length>0))];
const decade=(m:LibraryMovie):number|null=>typeof m.release_year==="number"?Math.floor(m.release_year/10)*10:null;
const compare=(a:LibraryMovie,b:LibraryMovie)=>a.title.localeCompare(b.title)||a.id.localeCompare(b.id);
function Shelf({title,description,picks,empty,id}:{title:string;description:string;picks:Pick[];empty:string;id?:string}){
 return <section id={id} className="omh-dashboard-section"><h2>{title}</h2><p className="omh-section-note">{description}</p>{picks.length?<div className="omh-film-shelf">{picks.map(({film:m,reason})=><Link className="omh-shelf-card" key={m.id} href={"/movies/"+m.id}><div className="movie-poster">{m.poster_url?<CatalogImage thumbnailWidth={500} src={m.poster_url} alt={m.title+" poster"} loading="lazy" decoding="async"/>:<div className="poster-placeholder"><strong>{m.title}</strong></div>}</div><h3>{m.title}</h3><p>{m.release_year??"Year unknown"}</p><p className="detail-muted">{reason}</p></Link>)}</div>:<p className="omh-personal-empty">{empty}</p>}</section>;
}
export default async function Discovery({searchParams}:{searchParams:Promise<{decade?:string;group?:string;movie?:string;person?:string}>}){
 const {data:{user}}=await getRenderUser();
 if(!user)redirect("/login?next=%2Fdiscover#auth-signin");
 const s=await createClient(),q=await searchParams;
 async function ids(table:"watchlist_items"|"omh_diary_entries"){
  const result=new Set<string>();
  for(let offset=0;;offset+=500){
   const {data,error}=await s.from(table).select("movie_id").eq("user_id",user!.id).order("id").range(offset,offset+499);
   if(error)throw error;
   for(const r of data??[])if(r.movie_id)result.add(r.movie_id);
   if((data??[]).length<500)return result;
  }
 }
 const [library,own,watched,saved]=await Promise.all([loadLibrary().catch(()=>null),loadOwnRatings().catch(()=>null),ids("omh_diary_entries").catch(()=>null),ids("watchlist_items").catch(()=>null)]);
 if(!library||!own||!watched)return <main className="section omh-member-dashboard"><div className="container"><Link href="/">← Home</Link><h1 className="omh-page-title">Movie Discovery</h1><p role="alert">Your catalog, ratings or viewing history could not be loaded. Please refresh to try again.</p><Link href="/movies">Browse Movie Catalog →</Link></div></main>;
 const films:LibraryMovie[]=library;
 const hidden=await getHiddenFeatures(user);
 const ratings:Record<string,number>=own.ratings;
 const rated=films.filter(m=>ratings[m.id]!=null).sort((a,b)=>ratings[b.id]-ratings[a.id]||compare(a,b));
 const unseen=films.filter(m=>ratings[m.id]==null&&!watched.has(m.id));
 const stats=new Map<string,{sum:number;count:number}>();
 for(const m of rated)for(const g of genres(m)){const v=stats.get(g)??{sum:0,count:0};v.sum+=ratings[m.id];v.count++;stats.set(g,v);}
 const favoriteGenres=[...stats].filter(([,v])=>v.sum/v.count>=7).sort((a,b)=>b[1].sum/b[1].count-a[1].sum/a[1].count||b[1].count-a[1].count);
 const preferred=new Set(favoriteGenres.map(([g])=>g));
 const matches=(m:LibraryMovie)=>genres(m).filter(g=>preferred.has(g));
 const affinity=(m:LibraryMovie)=>{const gs=matches(m);return gs.length?gs.reduce((sum,g)=>{const v=stats.get(g)!;return sum+v.sum/v.count;},0)/gs.length:0;};
 const recommended=unseen.filter(m=>matches(m).length).sort((a,b)=>affinity(b)-affinity(a)||(b.communityScore??0)-(a.communityScore??0)||compare(a,b)).slice(0,6).map(film=>({film,reason:"Matches your highly rated "+matches(film).join(" / ")+" films"}));
 const gems=unseen.filter(m=>m.communityCount>=3&&m.communityScore!==null&&m.communityScore>=8).sort((a,b)=>b.communityScore!-a.communityScore!||a.communityCount-b.communityCount||compare(a,b)).slice(0,6).map(film=>({film,reason:film.communityScore!.toFixed(2)+" / 10 · "+film.communityCount+" community ratings"}));
 const selectedMovie=typeof q.movie==="string"&&uuidPattern.test(q.movie)?films.find(m=>m.id===q.movie):undefined;
 const anchor=selectedMovie??rated.find(m=>ratings[m.id]>=8&&genres(m).some(g=>unseen.some(n=>genres(n).includes(g))));
 const related=anchor?unseen.filter(m=>m.id!==anchor.id&&genres(m).some(g=>genres(anchor).includes(g))).sort((a,b)=>genres(b).filter(g=>genres(anchor).includes(g)).length-genres(a).filter(g=>genres(anchor).includes(g)).length||Number(decade(b)===decade(anchor))-Number(decade(a)===decade(anchor))||compare(a,b)).slice(0,6).map(film=>({film,reason:"Shared genre: "+genres(film).filter(g=>genres(anchor).includes(g)).join(" / ")})):[];
 const decades:number[]=Array.from(new Set<number>(films.map(decade).filter((d):d is number=>d!==null))).sort((a:number,b:number)=>a-b);
 const chosen=decades.includes(Number(q.decade))?Number(q.decade):decades.find(d=>unseen.some(m=>decade(m)===d))??decades[0];
 const decadeFilms=unseen.filter(m=>decade(m)===chosen).sort(compare).slice(0,12).map(film=>({film,reason:genres(film).join(" / ")||"Explore this era"}));
 type Group={id:string;name:string};
 type FamilyScore={sum:number;count:number};
 const familyVisible=!hidden.includes("community");
 let groups:Group[]=[],familyFailed=false;
 let familyGroup:Group|undefined;
 let familyPicks:Pick[]=[];
 if(familyVisible)try{
   const groupIds:string[]=[];
   for(let offset=0;;offset+=500){
     const {data,error}=await s.from("family_group_members").select("group_id").eq("user_id",user.id).order("group_id").range(offset,offset+499);
     if(error)throw error;
     for(const row of data??[])groupIds.push(row.group_id);
     if((data??[]).length<500)break;
   }
   for(let i=0;i<groupIds.length;i+=100){
     const {data,error}=await s.from("family_groups").select("id,name").in("id",groupIds.slice(i,i+100));
     if(error)throw error;
     groups.push(...(data??[]) as Group[]);
   }
   groups.sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
   familyGroup=groups.find(g=>g.id===q.group)??groups[0];
   if(familyGroup){
     const memberIds:string[]=[];
     for(let offset=0;;offset+=500){
       const {data,error}=await s.from("family_group_members").select("user_id").eq("group_id",familyGroup.id).order("user_id").range(offset,offset+499);
       if(error)throw error;
       for(const row of data??[])memberIds.push(row.user_id);
       if((data??[]).length<500)break;
     }
     if(!memberIds.includes(user.id))throw Error("Group membership unavailable");
     const totals=new Map<string,FamilyScore>(),eligible=new Set<string>(unseen.map(m=>m.id));
     const others=memberIds.filter(id=>id!==user.id);
     for(let i=0;i<others.length;i+=100){
       for(let offset=0;;offset+=500){
         const {data,error}=await s.from("ratings").select("movie_id,user_id,score").in("user_id",others.slice(i,i+100)).order("movie_id").order("user_id").range(offset,offset+499);
         if(error)throw error;
         for(const r of data??[]){
           const score=Number(r.score);
           if(!eligible.has(r.movie_id)||r.score==null||!Number.isFinite(score)||score<1||score>10)continue;
           const v=totals.get(r.movie_id)??{sum:0,count:0};
           v.sum+=score;v.count++;totals.set(r.movie_id,v);
         }
         if((data??[]).length<500)break;
       }
     }
     familyPicks=unseen.filter(m=>{const v=totals.get(m.id);return v!==undefined&&v.sum/v.count>=8;}).sort((a,b)=>{const x=totals.get(a.id)!,y=totals.get(b.id)!;return y.sum/y.count-x.sum/x.count||y.count-x.count||compare(a,b);}).slice(0,6).map(film=>{const v=totals.get(film.id)!;return {film,reason:v.count>=2?(v.sum/v.count).toFixed(2)+" / 10 · "+v.count+" shared group ratings":"Highly rated by a group member"};});
   }
 }catch{familyFailed=true;familyPicks=[];}
 type CreditMatch={id:string;name:string;role:"performer"|"director";mean:number;count:number;movies:Set<string>};
 let actorPicks:Pick[]=[],directorPicks:Pick[]=[],focusedPersonPicks:Pick[]=[],peopleFailed=false;
 let focusedPersonName:string|undefined;
 const personId=typeof q.person==="string"&&uuidPattern.test(q.person)?q.person:undefined;
 const peopleVisible=featureVisible("/people",hidden);
 if(peopleVisible&&(personId||rated.length&&unseen.length))try{
   const {people,credits}=await loadCinemaCredits();
   const legacy=new Map<string,string>();
   for(let offset=0;;offset+=500){
     const {data,error}=await s.from("movies").select("id,movie_id").order("id").range(offset,offset+499);
     if(error)throw error;
     for(const m of data??[])legacy.set(m.movie_id,m.id);
     if((data??[]).length<500)break;
   }
   const personById=new Map(people.map(person=>[person.person_id,person] as const));
   const links=new Map<string,{personId:string;role:"performer"|"director";films:Set<string>}>();
   for(const c of credits){
     const role=cinemaRole(c.credit_type),id=legacy.get(c.movie_id);
     if(!role||!id||!personById.has(c.person_id))continue;
     const key=c.person_id+":"+role;
     const row=links.get(key)??{personId:c.person_id,role,films:new Set<string>()};
     row.films.add(id);links.set(key,row);
   }
   if(personId){
     const chosenPerson=people.find(p=>p.id===personId);
     if(chosenPerson){
       focusedPersonName=chosenPerson.name;
       const ids=new Set<string>();
       for(const row of links.values())if(row.personId===chosenPerson.person_id)for(const id of row.films)ids.add(id);
       focusedPersonPicks=unseen.filter(m=>ids.has(m.id)).sort(compare).slice(0,12).map(film=>({film,reason:"Catalog film featuring or directed by "+chosenPerson.name}));
     }
   }
   const matches:CreditMatch[]=[];
   for(const row of links.values()){
     const person=personById.get(row.personId);
     if(!person)continue;
     const scores=[...row.films].filter(id=>ratings[id]!=null).map(id=>ratings[id]);
     if(!scores.length)continue;
     const mean=scores.reduce((sum,n)=>sum+n,0)/scores.length;
     if(mean>=8)matches.push({id:person.id,name:person.name,role:row.role,mean,count:scores.length,movies:row.films});
   }
   matches.sort((a,b)=>b.mean-a.mean||b.count-a.count||a.name.localeCompare(b.name));
   function byRole(role:"performer"|"director"):Pick[]{
     const picks=new Map<string,Pick>();
     for(const person of matches.filter(p=>p.role===role)){
       for(const film of unseen.filter(m=>person.movies.has(m.id)).sort(compare)){
         if(!picks.has(film.id))picks.set(film.id,{film,reason:(role==="director"?"Directed by ":"Featuring ")+person.name+" · based on your film ratings"});
         if(picks.size>=6)return [...picks.values()];
       }
     }
     return [...picks.values()];
   }
   actorPicks=byRole("performer");directorPicks=byRole("director");
 }catch{peopleFailed=true;}
 const watchlist=unseen.filter(m=>saved?.has(m.id)).sort(compare);
 const candidates=watchlist.length?watchlist:recommended.length?recommended.map(p=>p.film):unseen.slice().sort(compare);
 const pick=candidates.length?candidates[Math.floor(Date.now()/86400000)%candidates.length]:null;
 return <main className="section omh-member-dashboard"><div className="container">
 <Link href="/">← Home</Link><div className="eyebrow">Discover your next favorite film</div><h1 className="omh-page-title">Movie Discovery</h1><p className="account-intro">Explore the catalog through your own tastes. These suggestions exclude titles you have rated or logged in your movie diary; an unlogged viewing may still appear.</p>
 <nav className="omh-link-grid" aria-label="Movie tools"><Link href="/movies">Movie Catalog →</Link><Link href="/watchlist">Watchlist →</Link>{peopleVisible&&<Link href="/people">People of Cinema →</Link>}{featureVisible("/timeline",hidden)&&<Link href="/timeline">Cinema Timeline →</Link>}</nav>
 {saved===null&&<p role="status">Watchlist unavailable; the daily pick uses other eligible titles.</p>}
 {selectedMovie&&<Shelf id="related-movies" title={"More Movies Like "+selectedMovie.title} description="Unrated and unlogged catalog films sharing genres with your selected movie." picks={related} empty="No other eligible films with matching genres yet."/>}
 {peopleVisible&&personId&&(peopleFailed?<p id="person-discoveries" role="status">Film credits are temporarily unavailable.</p>:focusedPersonName?<Shelf id="person-discoveries" title={"Discover More Films with "+focusedPersonName} description="Unrated and unlogged catalog films with a performer or director credit for this person." picks={focusedPersonPicks} empty="No other eligible films for this person in the catalog."/>:<p id="person-discoveries">No linked person was found.</p>)}
 <Shelf id="tonights-pick" title="Tonight’s Movie Pick" description="A daily suggestion, prioritizing unlogged films on your watchlist." picks={pick?[{film:pick,reason:watchlist.length?"From your watchlist":recommended.length?"Matches your tastes":"Explore a new-to-your-log film"}]:[]} empty="You have rated or logged every available title."/>
 <Shelf id="recommended-for-you" title="Recommended for You" description="Unrated, unlogged films matching genres you have rated 7 or above on average." picks={recommended} empty="Rate more films to build recommendations, or explore a decade below."/>
 <Shelf id="hidden-gems" title="Hidden Gems" description="Films with community averages of at least 8.00 from three or more members, not yet in your ratings or viewing log." picks={gems} empty="No qualifying community-rated films yet. Check back as more members rate movies."/>
 {!selectedMovie&&<Shelf id="related-movies" title={anchor?"Because You Enjoyed "+anchor.title:"Because You Enjoyed…"} description="Genre and era connections to a film you rated at least 8.00." picks={related} empty="Rate a favorite film to discover similar titles."/>}
 {familyVisible&&<section className="omh-dashboard-section" id="family-favorites"><h2>Family Favorites</h2><p className="omh-section-note">Discover films rated highly by members of one family group. Only ratings already shared with you are used; groups are never combined.</p>{familyFailed?<p role="status">Family favorites are temporarily unavailable.</p>:groups.length&&familyGroup?<><form action="/discover#family-favorites" method="get" className="account-form"><label htmlFor="discover-group">Choose your family group</label><select id="discover-group" name="group" defaultValue={familyGroup.id}>{groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select>{chosen!=null&&<input type="hidden" name="decade" value={chosen}/>}<button type="submit" className="button-secondary">Show group favorites</button></form><Shelf title={"Discoveries from "+familyGroup.name} description="Unrated, unlogged films with shared group scores averaging at least 8.00. Single-member scores are not displayed." picks={familyPicks} empty="No qualifying shared ratings for films you have not rated or logged yet."/><Link href={"/families/"+familyGroup.id+"#family-ratings"}>View group ratings →</Link></>:<p>Join a <Link href="/families">family group</Link> to discover shared favorites.</p>}</section>}
 {peopleVisible&&<>{peopleFailed?<p role="status">Performer and director suggestions are temporarily unavailable.</p>:<><Shelf id="favorite-performers" title="Actors &amp; Actresses You Enjoy" description="Unrated, unlogged films featuring performers whose films you have rated 8 or higher on average." picks={actorPicks} empty="Rate more films or explore People of Cinema to discover favorite performers."/><Shelf id="favorite-directors" title="Discover a Director" description="Find more work by directors whose films you have rated highly." picks={directorPicks} empty="More director suggestions will appear as you rate films and credits are added."/></>}<Link href="/people">Explore the complete People of Cinema directory →</Link></>}
 <section className="omh-dashboard-section"><h2>Explore a Decade</h2><form action="/discover#decade-results" method="get" className="account-form"><label htmlFor="discover-decade">Select an era</label>{familyGroup&&<input type="hidden" name="group" value={familyGroup.id}/>}<select name="decade" id="discover-decade" defaultValue={chosen??""}>{decades.map(d=><option key={d} value={d}>{d}s</option>)}</select><button type="submit" className="button-secondary">Explore decade</button></form><div id="decade-results"><Shelf title={chosen?chosen+"s discoveries":"Decade discoveries"} description="Up to twelve titles from this era that are not rated or logged by you." picks={decadeFilms} empty="No remaining unrated, unlogged movies for this decade."/></div></section>
 <p className="detail-muted">Your suggestions use your own saved ratings, viewing history and watchlist, plus qualifying community averages, public film credits and ratings already visible to you in your selected family group. Your personal suggestions are not shared with other members.</p>
 </div></main>;
}
