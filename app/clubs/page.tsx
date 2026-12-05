import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "../lib/supabase/server";
import {createClub} from "./actions";
export default async function Clubs({searchParams}:{searchParams:Promise<{q?:string;page?:string;error?:string;view?:string}>}){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");
 const p=await searchParams;const q=typeof p.q==="string"?p.q.trim().slice(0,80):"";const page=Math.max(1,Math.min(10000,Math.floor(Number(p.page)||1)));const size=30;const mine=p.view==="mine";
 let query=s.from("omh_clubs").select("id,owner_id,name,description",{count:"exact"}).order("name").order("id");
 if(q)query=query.ilike("name","%"+q.replace(/[\\%_]/g,c=>"\\"+c)+"%");
 const membership=await s.from("omh_club_members").select("club_id").eq("user_id",user.id).limit(1000);
 const ids=(membership.data??[]).map(m=>m.club_id);
 if(mine)query=ids.length?query.or("owner_id.eq."+user.id+",id.in.("+ids.join(",")+")"):query.eq("owner_id",user.id);
 const clubs=await query.range((page-1)*size,page*size-1);
 const joined=new Set((membership.data??[]).map(m=>m.club_id));const href=(n:number)=>"/clubs?"+new URLSearchParams({q,page:String(n),...(mine?{view:"mine"}:{})});
 return <main className="section omh-community-page omh-clubs-page"><div className="container"><Link className="back-link" href={mine?"/my-movie-house/connections":"/community"}>{mine?"← My Connections":"← Our Community"}</Link><div className="eyebrow">Discover cinema together</div><h1 className="omh-page-title">{mine?"My Movie Clubs":"Movie Clubs"}</h1><p className="account-intro">Find a club for a favorite genre, director, decade or shared viewing project. Signed-in members can join any listed club. Discussions are visible only to current club members and its owner.</p>{p.error&&<p role="alert">Unable to complete that action.</p>}
 <nav className="omh-social-nav" aria-label="Club views"><Link href="/clubs" aria-current={!mine?"page":undefined}>Discover clubs</Link><Link href="/clubs?view=mine" aria-current={mine?"page":undefined}>My Movie Clubs</Link></nav>
 <details className="account-card"><summary>Create a movie club</summary><form className="account-form" action={createClub}><label>Club name<input name="name" required maxLength={80}/></label><label>Description<textarea name="description" maxLength={1000}/></label><button className="button-primary" type="submit">Create club</button></form></details>
 <form className="account-form" action="/clubs" method="get">{mine&&<input type="hidden" name="view" value="mine"/>}<label>Search clubs<input name="q" type="search" enterKeyHint="search" defaultValue={q} maxLength={80}/></label><button className="button-secondary" type="submit">Search</button></form>
 {clubs.error||membership.error?<p role="alert">Club directory unavailable.</p>:<><p>{clubs.count??0} matching clubs</p><div className="omh-community-grid">{(clubs.data??[]).map(c=><article className="account-card" key={c.id}><div className="eyebrow">{c.owner_id===user.id?"Your club":joined.has(c.id)?"Member":"Open membership"}</div><h2>{c.name}</h2><p>{c.description??"A place to talk about cinema."}</p><Link className="button-secondary" href={"/clubs/"+c.id}>Open club →</Link></article>)}</div><nav className="omh-admin-actions" aria-label="Club pages">{page>1&&<Link href={href(page-1)}>Previous</Link>}{(clubs.count??0)>page*size&&<Link href={href(page+1)}>Next</Link>}</nav></>}</div></main>;
}
