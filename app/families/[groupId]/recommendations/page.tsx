import Link from "next/link";
import {after} from "next/server";
import {sendGroupEmails} from "../../../lib/group-email";
import {redirect,notFound} from "next/navigation";
import {createClient} from "../../../lib/supabase/server";
import CatalogImage from "../../../components/catalog-image";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function context(groupId:string){
 if(!uuid.test(groupId))notFound();
 const s=await createClient();
 const {data:{user}}=await s.auth.getUser();
 if(!user)redirect("/login");
 const {data:membership,error}=await s.from("family_group_members").select("role").eq("group_id",groupId).eq("user_id",user.id).maybeSingle();
 if(error||!membership)redirect("/families");
 return {s,user,membership};
}
async function recommend(groupId:string,form:FormData){
 "use server";
 const {s,user}=await context(groupId);
 const back="/families/"+groupId+"/recommendations";
 const movie=String(form.get("movie")??""),message=String(form.get("message")??"").trim();
 if(!uuid.test(movie)||message.length>500)redirect(back+"?error=invalid");
 const {error}=await s.from("omh_group_recommendations").insert({group_id:groupId,user_id:user.id,movie_id:movie,message});
 if(!error)after(async()=>{try{await sendGroupEmails(user.id);}catch{console.error("Group recommendation email processing failed");}});
 redirect(back+(error?error.code==="23505"?"?error=duplicate":"?error=save":"?saved=1"));
}
async function remove(groupId:string,form:FormData){
 "use server";
 const {s}=await context(groupId);
 const back="/families/"+groupId+"/recommendations";
 const id=String(form.get("id")??"");
 if(!uuid.test(id)||form.get("confirm")!=="yes")redirect(back+"?error=invalid");
 const {data,error}=await s.from("omh_group_recommendations").delete().eq("group_id",groupId).eq("id",id).select("id").maybeSingle();
 redirect(back+(error||!data?"?error=save":"?removed=1"));
}
type Movie={title:string;release_year:number|null;poster_url:string|null};
export default async function GroupRecommendations({params,searchParams}:{params:Promise<{groupId:string}>;searchParams:Promise<{q?:string;error?:string;saved?:string;removed?:string}>}){
 const {groupId}=await params;
 const {s,user,membership}=await context(groupId);
 const query=await searchParams;
 const q=typeof query.q==="string"?query.q.trim().slice(0,100):"";
 const [{data:group},rows,catalog]=await Promise.all([
 s.from("family_groups").select("name").eq("id",groupId).maybeSingle(),
 s.from("omh_group_recommendations").select("id,user_id,movie_id,message,created_at,movie:movies(title,release_year,poster_url)").eq("group_id",groupId).order("created_at",{ascending:false}).order("id",{ascending:false}).limit(100),
 q?s.from("movies").select("id,title,release_year").ilike("title","%"+q.replace(/[\\%_]/g,"\\$&")+"%").order("title").limit(50):Promise.resolve({data:[],error:null})
 ]);
 if(!group)notFound();
 const ids=[...new Set((rows.data??[]).map(r=>r.user_id))];
 const names=ids.length?await s.from("profiles").select("id,display_name").in("id",ids):{data:[],error:null};
 const labels=new Map((names.data??[]).map(p=>[p.id,p.display_name]));
 const canModerate=["owner","admin"].includes(membership.role);
 return <main className="account-page omh-community-page"><div className="account-shell">
 <Link className="back-link" href={"/families/"+groupId}>← Back to group</Link>
 <div className="eyebrow">{group.name}</div><h1>Group Movie Recommendations</h1>
 <p className="account-intro">Share a film with your group. Your recommendation and optional message are visible to current group members.</p>
 {query.saved&&<p role="status" className="account-alert account-success">Recommendation shared.</p>}{query.removed&&<p role="status">Recommendation removed.</p>}{query.error&&<p role="alert" className="account-alert account-error">{query.error==="duplicate"?"You already recommended that movie to this group.":"Unable to complete the action. Please try again."}</p>}
 <section className="account-card"><h2>Recommend a movie</h2><form method="get" className="account-form"><label htmlFor="group-film-search">Search the movie catalog</label><input id="group-film-search" name="q" defaultValue={q} maxLength={100} required/><button className="button-secondary">Search</button></form>
 {catalog.error?<p role="alert">Unable to search movies.</p>:q&&(catalog.data??[]).length?<form action={recommend.bind(null,groupId)} className="account-form"><label htmlFor="group-film">Choose a movie</label><select id="group-film" name="movie" required defaultValue=""><option value="" disabled>Select a film</option>{(catalog.data??[]).map(m=><option key={m.id} value={m.id}>{m.title} ({m.release_year??"?"})</option>)}</select><label htmlFor="group-message">Why do you recommend it? (optional)</label><textarea id="group-message" name="message" rows={3} maxLength={500}/><button className="button-primary">Share with group</button></form>:q?<p>No matching films. Try another title.</p>:null}
 </section><section className="account-card" style={{marginTop:24}}><h2>Recent recommendations</h2>
 {rows.error?<p role="alert">Unable to load recommendations.</p>:!(rows.data??[]).length?<p>No recommendations yet.</p>:(rows.data??[]).map(r=>{const movie=(Array.isArray(r.movie)?r.movie[0]:r.movie) as Movie|null;return <article key={r.id} className="omh-list-row"><div style={{display:"flex",gap:12,alignItems:"start",minWidth:0}}><CatalogImage src={movie?.poster_url} alt="" width={54} height={81} loading="lazy" style={{width:54,height:81,objectFit:"contain",flexShrink:0}}/><div style={{minWidth:0}}><h3><Link href={"/movies/"+r.movie_id}>{movie?.title??"Movie"} {movie?.release_year?"("+movie.release_year+")":""}</Link></h3><p className="detail-muted">Recommended by {r.user_id===user.id?"you":labels.get(r.user_id)??"Member"}</p>{r.message&&<p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{r.message}</p>}</div></div>
 {(r.user_id===user.id||canModerate)&&<details><summary>Manage recommendation</summary><form action={remove.bind(null,groupId)} className="account-form"><input type="hidden" name="id" value={r.id}/><label><input type="checkbox" name="confirm" value="yes" required style={{width:"auto"}}/> Confirm removal</label><button className="button-secondary">Remove</button></form></details>}</article>;})}
 <p className="detail-muted">Showing up to 100 recent recommendations. Email summaries follow each member’s group notification preferences.</p></section></div></main>;
}
