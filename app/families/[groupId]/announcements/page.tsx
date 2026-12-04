import Link from "next/link";
import {after} from "next/server";
import {redirect,notFound} from "next/navigation";
import {createClient} from "../../../lib/supabase/server";
import {sendGroupEmails} from "../../../lib/group-email";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function context(group:string){
 if(!uuid.test(group))notFound();
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");
 const {data:member,error}=await s.from("family_group_members").select("role").eq("group_id",group).eq("user_id",user.id).maybeSingle();
 if(error||!member)redirect("/families");
 return {s,user,admin:["owner","admin"].includes(member.role)};
}
async function post(group:string,form:FormData){
 "use server";
 const {s,user,admin}=await context(group);const back="/families/"+group+"/announcements";
 const title=String(form.get("title")??"").trim(),body=String(form.get("body")??"").trim();
 if(!admin||!title||title.length>120||!body||body.length>2000)redirect(back+"?error=invalid");
 const {error}=await s.from("omh_group_announcements").insert({group_id:group,title,body});
 if(!error)after(async()=>{try{await sendGroupEmails(user.id);}catch{console.error("Announcement email processing failed");}});
 redirect(back+(error?"?error=save":"?saved=1"));
}
async function remove(group:string,form:FormData){
 "use server";
 const {s,admin}=await context(group);const back="/families/"+group+"/announcements";const id=String(form.get("id")??"");
 if(!admin||!uuid.test(id)||form.get("confirm")!=="yes")redirect(back+"?error=invalid");
 const {data,error}=await s.from("omh_group_announcements").delete().eq("group_id",group).eq("id",id).select("id").maybeSingle();
 redirect(back+(error||!data?"?error=save":"?removed=1"));
}
export default async function Announcements({params,searchParams}:{params:Promise<{groupId:string}>;searchParams:Promise<{saved?:string;removed?:string;error?:string}>}){
 const {groupId}=await params;const {s,admin}=await context(groupId);const q=await searchParams;
 const [{data:group},rows]=await Promise.all([s.from("family_groups").select("name").eq("id",groupId).maybeSingle(),s.from("omh_group_announcements").select("id,title,body,created_at").eq("group_id",groupId).order("created_at",{ascending:false}).limit(100)]);
 if(!group)notFound();
 return <main className="account-page omh-community-page"><div className="account-shell"><Link className="back-link" href={"/families/"+groupId}>← Back to group</Link><div className="eyebrow">{group.name}</div><h1 className="omh-page-title">Group Announcements</h1><p className="account-intro">Private updates for current members of this group. Email summaries follow each member’s preferences.</p>
 {q.saved&&<p role="status" className="account-alert account-success">Announcement posted.</p>}{q.removed&&<p role="status" className="account-alert account-success">Announcement removed.</p>}{q.error&&<p role="alert" className="account-alert account-error">Unable to complete that request. Check your permissions, message length and daily limit.</p>}
 {admin&&<section className="account-card"><h2>Post an announcement</h2><form action={post.bind(null,groupId)} className="account-form"><label htmlFor="title">Title</label><input id="title" name="title" maxLength={120} required/><label htmlFor="body">Message</label><textarea id="body" name="body" rows={5} maxLength={2000} required/><button className="button-primary">Post to group</button><p className="detail-muted">Maximum 10 announcements per group per day.</p></form></section>}
 <section className="account-card" style={{marginTop:24}}><h2>Recent announcements</h2>{rows.error?<p role="alert">Unable to load announcements.</p>:!rows.data?.length?<p className="omh-social-empty">No announcements yet.</p>:rows.data.map(a=><article key={a.id} className="omh-social-record"><h3>{a.title}</h3><p className="detail-muted">{new Date(a.created_at).toISOString().slice(0,10)}</p><p className="omh-social-message">{a.body}</p>{admin&&<details><summary>Manage announcement</summary><form action={remove.bind(null,groupId)} className="account-form"><input type="hidden" name="id" value={a.id}/><label><input type="checkbox" name="confirm" value="yes" required/> Confirm removal</label><button className="button-secondary">Remove</button></form></details>}</article>)}</section></div></main>;
}
