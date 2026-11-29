import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {createClient} from "../../../../lib/supabase/server";
import {addReply,removeReply} from "../../../actions";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export default async function Thread({params,searchParams}:{params:Promise<{id:string;thread:string}>;searchParams:Promise<{page?:string;saved?:string;error?:string}>}){
 const {id,thread}=await params;if(!uuid.test(id)||!uuid.test(thread))notFound();const p=await searchParams;
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");
 const page=Math.max(1,Math.min(10000,Math.floor(Number(p.page)||1)));const size=50;
 const [club,topic,replies]=await Promise.all([s.from("omh_clubs").select("name,owner_id").eq("id",id).maybeSingle(),s.from("omh_club_threads").select("id,author_id,title,body,created_at").eq("club_id",id).eq("id",thread).maybeSingle(),s.from("omh_club_replies").select("id,author_id,body,created_at",{count:"exact"}).eq("club_id",id).eq("thread_id",thread).order("created_at").order("id").range((page-1)*size,page*size-1)]);
 if(club.error||!club.data||topic.error||!topic.data)notFound();
 const owner=club.data.owner_id===user.id;const authorIds=[...new Set([topic.data.author_id,...(replies.data??[]).map(r=>r.author_id)].filter((v):v is string=>typeof v==="string"))];
 const profiles=authorIds.length?await s.from("profiles").select("id,display_name").in("id",authorIds):{data:[]};
 const names=new Map((profiles.data??[]).map(r=>[r.id,r.display_name]));const author=(v:string|null)=>v===user.id?"You":v?names.get(v)??"Club member":"Former member";
 return <main className="section"><div className="container"><Link className="back-link" href={"/clubs/"+id}>← {club.data.name}</Link><h1 className="omh-page-title">{topic.data.title}</h1>{p.saved&&<p role="status">Reply saved.</p>}{p.error&&<p role="alert">Unable to save reply.</p>}<article className="account-card"><p className="detail-muted">{author(topic.data.author_id)} · {topic.data.created_at.slice(0,10)}</p><p className="detail-prose" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{topic.data.body}</p></article>
 <section className="omh-dashboard-section"><h2>Replies</h2>{replies.error?<p role="alert">Replies unavailable.</p>:<>{(replies.data??[]).map(r=><article className="account-card" key={r.id}><p className="detail-muted">{author(r.author_id)} · {r.created_at.slice(0,10)}</p><p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{r.body}</p>{(owner||r.author_id===user.id)&&<form action={removeReply}><input type="hidden" name="club" value={id}/><input type="hidden" name="id" value={r.id}/><button className="button-secondary" type="submit">Remove reply</button></form>}</article>)}<nav className="omh-admin-actions">{page>1&&<Link href={"/clubs/"+id+"/threads/"+thread+"?page="+(page-1)}>Previous</Link>}{(replies.count??0)>page*size&&<Link href={"/clubs/"+id+"/threads/"+thread+"?page="+(page+1)}>Next</Link>}</nav></>}
 <form action={addReply} className="account-card account-form"><input type="hidden" name="club" value={id}/><input type="hidden" name="thread" value={thread}/><label>Your reply<textarea name="body" rows={4} maxLength={2000} required/></label><button className="button-primary" type="submit">Post reply</button></form></section></div></main>;
}
