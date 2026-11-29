import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {createClient} from "../../lib/supabase/server";
import {submitReport} from "./actions";
export default async function ReportMovie({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{saved?:string;error?:string}>}){
 const {id}=await params;const p=await searchParams;if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))notFound();
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");const {data:movie,error}=await s.from("movies").select("id,title").eq("id",id).maybeSingle();if(error||!movie)notFound();
 return <main className="section"><div className="container"><Link className="back-link" href={"/movies/"+id}>← {movie.title}</Link><h1 className="omh-page-title">Report a film page</h1><p>Your report will be sent to authorized catalog administrators. Please do not include confidential personal information.</p>{p.saved?<p role="status">Report received. Thank you for helping improve our collection.</p>:<form className="account-card account-form" action={submitReport}>{p.error&&<p role="alert">Could not submit report. Please check the description.</p>}<input type="hidden" name="movie" value={id}/><label>Reason<select name="category">{["Incorrect information","Image concern","Inappropriate content","Other"].map(t=><option key={t}>{t}</option>)}</select></label><label>Describe the issue<textarea name="description" required minLength={10} maxLength={1000} rows={5}/></label><button type="submit" className="button-primary">Submit report</button></form>}</div></main>;
}
