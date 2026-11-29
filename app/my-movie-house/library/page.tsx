import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "../../lib/supabase/server";
import {addDiary,removeDiary,addOwnership,removeOwnership,createList,addListItem,removeListItem,setListVisibility} from "./actions";
type Film={id:string;title:string;release_year:number|null};
type Diary={id:string;movie_id:string;watched_on:string;viewing_context:string|null;notes:string|null};
type Ownership={movie_id:string;format:string;edition:string|null;acquired_on:string|null};
type MovieList={id:string;name:string;description:string|null;visibility:string};
type ListItem={list_id:string;movie_id:string};
const formats=["4K UHD","Blu-ray","DVD","Digital","VHS","Other"];
function MovieSelect({movies,selected}:{movies:Film[];selected?:string}){return <select name="movie" required defaultValue={selected??""} aria-label="Movie"><option value="" disabled>Select a movie</option>{movies.map(m=><option value={m.id} key={m.id}>{m.title} {m.release_year? "("+m.release_year+")":""}</option>)}</select>;}
export default async function PersonalLibrary({searchParams}:{searchParams:Promise<{movie?:string;saved?:string;error?:string}>}){
 const params=await searchParams;const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");
 const [catalog,d,o,l,i]=await Promise.all([
 s.from("movies").select("id,title,release_year").order("title").limit(1000),
 s.from("omh_diary_entries").select("id,movie_id,watched_on,viewing_context,notes").eq("user_id",user.id).order("watched_on",{ascending:false}).order("id").limit(1000),
 s.from("omh_owned_movies").select("movie_id,format,edition,acquired_on").eq("user_id",user.id).order("format").order("movie_id").limit(1000),
 s.from("omh_movie_lists").select("id,name,description,visibility").eq("user_id",user.id).order("created_at",{ascending:false}).limit(1000),
 s.from("omh_movie_list_items").select("list_id,movie_id").eq("user_id",user.id).order("created_at").limit(1000)]);
 const movies=(catalog.data??[]) as Film[];const diary=(d.data??[]) as Diary[];const owned=(o.data??[]) as Ownership[];const lists=(l.data??[]) as MovieList[];const items=(i.data??[]) as ListItem[];
 const selected=movies.some(m=>m.id===params.movie)?params.movie:undefined;
 const titles=new Map(movies.map(m=>[m.id,m.title]));
 const failed=Boolean(catalog.error||d.error||o.error||l.error||i.error);
 return <main className="section"><div className="container"><Link className="back-link" href="/my-movie-house">← My Movie House</Link><div className="eyebrow">Private personal library</div><h1 className="omh-page-title">My Collection &amp; Diary</h1><p className="account-intro">Keep track of what you watch, which editions you own, and films you want to organize into your own lists. Your diary and ownership stay private. Lists are private unless you explicitly publish them.</p>
 {params.saved&&<p role="status" className="account-alert account-success">Your changes were saved.</p>}{params.error&&<p role="alert" className="account-alert account-error">Your changes could not be saved. Check the form and try again.</p>}
 {failed?<p role="alert" className="account-alert account-error">The personal library is temporarily unavailable.</p>:<>
 <div className="omh-link-grid"><a href="#diary">Movie Diary →</a><a href="#ownership">Movie Ownership →</a><a href="#lists">Custom Lists →</a></div>
 <section id="diary" className="omh-dashboard-section"><h2>My Movie Diary</h2><div className="account-card"><form action={addDiary} className="account-form"><label>Movie<MovieSelect movies={movies} selected={selected}/></label><label>Date watched<input name="date" type="date" required/></label><label>Where or with whom (optional)<input name="context" maxLength={120}/></label><label>Private notes (optional)<textarea name="notes" rows={4} maxLength={2000}/></label><button className="button-primary" type="submit">Log a viewing</button></form></div>
 <p className="omh-section-note">{diary.length} recorded viewings{diary.length===1000?" (first 1,000 shown)":""}. Rewatches count as separate viewings.</p>
 {diary.map(entry=><article className="account-card" key={entry.id}><h3><Link href={"/movies/"+entry.movie_id}>{titles.get(entry.movie_id)??"Movie"}</Link></h3><p>{entry.watched_on}{entry.viewing_context?" · "+entry.viewing_context:""}</p>{entry.notes&&<p className="detail-prose">{entry.notes}</p>}<form action={removeDiary}><input type="hidden" name="id" value={entry.id}/><button className="button-secondary" type="submit">Remove viewing</button></form></article>)}
 </section>
 <section id="ownership" className="omh-dashboard-section"><h2>My Movie Ownership</h2><div className="account-card"><form action={addOwnership} className="account-form"><label>Movie<MovieSelect movies={movies} selected={selected}/></label><label>Format<select name="format" required>{formats.map(f=><option key={f}>{f}</option>)}</select></label><label>Edition (optional)<input name="edition" maxLength={200}/></label><label>Date acquired (optional)<input name="date" type="date"/></label><button className="button-primary" type="submit">Save owned format</button></form></div>
 <p className="omh-section-note">{new Set(owned.map(x=>x.movie_id)).size} unique films owned across {owned.length} format records.</p><div className="omh-stat-grid">{formats.map(f=><div key={f} className="omh-stat"><span className="detail-label">{f}</span><strong>{owned.filter(x=>x.format===f).length}</strong></div>)}</div>
 {owned.map(entry=><article className="account-card" key={entry.movie_id+entry.format}><h3><Link href={"/movies/"+entry.movie_id}>{titles.get(entry.movie_id)??"Movie"}</Link></h3><p>{entry.format}{entry.edition?" · "+entry.edition:""}{entry.acquired_on?" · "+entry.acquired_on:""}</p><form action={removeOwnership}><input type="hidden" name="movie" value={entry.movie_id}/><input type="hidden" name="format" value={entry.format}/><button className="button-secondary" type="submit">Remove format</button></form></article>)}
 </section>
 <section id="lists" className="omh-dashboard-section"><h2>My Custom Movie Lists</h2><div className="account-card"><form action={createList} className="account-form"><label>List name<input name="name" required maxLength={80} placeholder="Favorite Westerns"/></label><label>Description<textarea name="description" maxLength={500}/></label><button className="button-primary" type="submit">Create private list</button></form></div>
 {lists.map(list=><article className="account-card" key={list.id}><h3>{list.name}</h3><p className="detail-muted">{list.visibility==="public"?"Public list":"Private list"}</p>{list.description&&<p>{list.description}</p>}{list.visibility==="public"&&<Link href={"/lists/"+list.id}>Open shareable public page →</Link>}<form action={setListVisibility} className="account-form"><input type="hidden" name="list" value={list.id}/><input type="hidden" name="visibility" value={list.visibility==="public"?"private":"public"}/>{list.visibility!=="public"&&<label><input type="checkbox" name="confirm" value="yes" required/> Publish this list name, description and films for anyone to view.</label>}<button className="button-secondary" type="submit">{list.visibility==="public"?"Make private":"Publish list"}</button></form><form action={addListItem} className="account-form"><input name="list" type="hidden" value={list.id}/><label>Add film<MovieSelect movies={movies} selected={selected}/></label><button type="submit" className="button-primary">Add to list</button></form>{items.filter(item=>item.list_id===list.id).map(item=><div key={item.movie_id} className="omh-list-row"><Link href={"/movies/"+item.movie_id}>{titles.get(item.movie_id)??"Movie"}</Link><form action={removeListItem}><input type="hidden" name="list" value={list.id}/><input type="hidden" name="movie" value={item.movie_id}/><button className="button-secondary" type="submit">Remove</button></form></div>)}</article>)}
 </section></>}
 </div></main>;
}
