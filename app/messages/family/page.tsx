import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "../../lib/supabase/server";
import {uuidPattern} from "../../lib/seo";
import CatalogImage from "../../components/catalog-image";
import MemberAvatar from "../../components/member-avatar";
import {sendFamilyMessage} from "./actions";
export const metadata={title:"Family Messages",robots:{index:false,follow:false}};
type Film={id:string;title:string;release_year:number|null;poster_url:string|null};
type Group={id:string;name:string};
type Person={id:string;display_name:string;avatar_url:string|null};
type Msg={id:string;sender_id:string;body:string;movie_id:string|null;created_at:string};
export default async function FamilyMessages({searchParams}:{searchParams:Promise<{group?:string;page?:string;error?:string;movie?:string}>}){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fmessages%2Ffamily");
 const p=await searchParams,group=typeof p.group==="string"&&uuidPattern.test(p.group)?p.group:null,film=typeof p.movie==="string"&&uuidPattern.test(p.movie)?p.movie:null,page=Math.max(1,Math.min(10000,Math.floor(Number(p.page)||1))),size=50;
 const [memberships,test]=await Promise.all([s.from("family_group_members").select("group_id,family_group:family_groups!family_group_members_group_id_fkey(id,name)").eq("user_id",user.id),s.rpc("omh_is_test_account")]);
 const groups:Group[]=(memberships.data??[]).flatMap(row=>{const g=Array.isArray(row.family_group)?row.family_group[0]:row.family_group;return g?[g]:[];}).sort((a,b)=>a.name.localeCompare(b.name));
 const selected=groups.find(g=>g.id===group);
 const messages=selected?await s.from("omh_family_messages").select("id,sender_id,body,movie_id,created_at",{count:"exact"}).eq("group_id",selected.id).order("created_at",{ascending:false}).order("id",{ascending:false}).range((page-1)*size,page*size-1):null;
 const rows=(messages?.data??[]) as Msg[],peopleIds=[...new Set(rows.map(m=>m.sender_id))],filmIds=[...new Set([...rows.flatMap(m=>m.movie_id?[m.movie_id]:[]),...(film?[film]:[])])];
 const [people,films,catalog]=await Promise.all([
  peopleIds.length?s.from("omh_member_directory").select("id,display_name,avatar_url").in("id",peopleIds):Promise.resolve({data:[] as Person[],error:null}),
  filmIds.length?s.from("movies").select("id,title,release_year,poster_url").in("id",filmIds):Promise.resolve({data:[] as Film[],error:null}),
  selected?s.from("movies").select("id,title,release_year").order("title").limit(1000):Promise.resolve({data:[],error:null})
 ]);
 const profiles=new Map<string,Person>((people.data??[]).map((x:Person)=>[x.id,x])),movieMap=new Map<string,Film>((films.data??[]).map((x:Film)=>[x.id,x]));
 return <main className="section"><div className="container">
 <Link href="/messages" className="back-link">← My Messages</Link><h1 className="omh-page-title">Family Messages</h1><p className="account-intro">Private conversations for each of your family groups. Only current members can read messages posted during their membership.</p>
 <style>{`.omh-family-chat-grid{display:grid;grid-template-columns:minmax(190px,1fr) minmax(0,2fr);gap:18px;align-items:start}.omh-family-chat-links{display:grid;gap:8px}.omh-family-chat-links a{padding:12px;border:1px solid var(--border);border-radius:8px;overflow-wrap:anywhere}.omh-family-chat-links a[aria-current=page]{border-color:var(--burgundy);background:var(--background)}.omh-family-chat-thread{display:flex;flex-direction:column;gap:14px;margin:20px 0}.omh-family-chat-bubble{max-width:88%;min-width:0;align-self:flex-start;background:var(--background);border:1px solid var(--border);border-radius:12px;padding:12px;overflow-wrap:anywhere}.omh-family-chat-bubble[data-mine=true]{align-self:flex-end;background:var(--burgundy);color:white}.omh-family-chat-bubble p{white-space:pre-wrap;margin:8px 0}.omh-family-chat-person{display:flex;align-items:center;gap:8px}.omh-family-chat-person .friend-avatar{width:30px;height:30px;flex-basis:30px}.omh-family-chat-bubble small{display:block;font-size:11px;opacity:.9}.omh-family-chat-film{display:flex;align-items:center;gap:12px;padding:10px;background:var(--surface);color:var(--foreground);border-radius:6px}.omh-family-chat-film img{width:54px;height:auto}.omh-family-chat-film a{color:var(--burgundy);text-decoration:underline}@media(max-width:720px){.omh-family-chat-grid{grid-template-columns:1fr}.omh-family-chat-grid[data-selected=true] aside{display:none}}`}</style>
 {typeof p.error==="string"&&<p role="alert" className="account-alert account-error">{p.error.slice(0,250)}</p>}
 {memberships.error&&<p role="alert">Family memberships are temporarily unavailable.</p>}
 <div className="omh-family-chat-grid" data-selected={Boolean(selected)}><aside className="account-card"><h2>My family groups</h2><div className="omh-family-chat-links">{groups.length?groups.map(g=><Link key={g.id} href={"/messages/family?group="+g.id+(film?"&movie="+film:"")} aria-current={g.id===group?"page":undefined}>{g.name}</Link>):<p>No family groups yet. <Link href="/families">My Family Groups →</Link></p>}</div></aside>
 <section className="account-card"><Link href="/messages/family">All family conversations →</Link>
 {selected?<><h2>{selected.name}</h2><p><Link href={"/families/"+selected.id}>Family group details →</Link></p>
 {messages?.error?<p role="alert">Messages could not be loaded.</p>:<><div className="omh-home-links">{page>1&&<Link href={"/messages/family?group="+selected.id+"&page="+(page-1)}>Newer messages →</Link>}{(messages?.count??0)>page*size&&<Link href={"/messages/family?group="+selected.id+"&page="+(page+1)}>← Older messages</Link>}<Link href={"/messages/family?group="+selected.id}>Refresh conversation</Link></div>
 {rows.length===0?<p>Start a conversation about your next movie night.</p>:<div className="omh-family-chat-thread">{[...rows].reverse().map(m=>{const author=profiles.get(m.sender_id),movie=m.movie_id?movieMap.get(m.movie_id):undefined;return <article key={m.id} className="omh-family-chat-bubble" data-mine={m.sender_id===user.id}><div className="omh-family-chat-person"><span className="friend-avatar"><MemberAvatar src={author?.avatar_url} name={author?.display_name}/></span><strong>{m.sender_id===user.id?"You":author?.display_name??"Family member"}</strong></div><p>{m.body}</p>{movie&&<div className="omh-family-chat-film">{movie.poster_url&&<CatalogImage src={movie.poster_url} alt="" thumbnailWidth={330} width={54} height={81}/>}<div><strong><Link href={"/movies/"+movie.id}>{movie.title}</Link></strong><small>{movie.release_year}</small></div></div>}<small>{new Date(m.created_at).toISOString().slice(0,16).replace("T"," ")} UTC</small></article>;})}</div>}</>}
 {!test.error&&test.data===false?<form action={sendFamilyMessage} className="account-form"><input type="hidden" name="group" value={selected.id}/><label htmlFor="family-body">Write a message</label><textarea id="family-body" name="body" maxLength={2000} placeholder="Write a message or choose a movie below…" rows={3}/><label htmlFor="family-film">Share a movie (optional)</label><select id="family-film" name="movie" defaultValue={film&&movieMap.has(film)?film:""}><option value="">No attachment</option>{(catalog.data??[]).map(m=><option value={m.id} key={m.id}>{m.title} ({m.release_year})</option>)}</select><button className="button-primary" type="submit">Send to family</button></form>:<p className="detail-muted">Sending messages is unavailable for this account.</p>}</>:<><h2>{group?"Family conversation unavailable":"Choose a family group"}</h2><p>Each family has its own conversation. Messages are never shared across groups.</p></>}
 </section></div></div></main>;
}
