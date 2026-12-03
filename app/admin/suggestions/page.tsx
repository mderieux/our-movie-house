import Link from "next/link";
import {requireCatalogAdmin} from "../access";
import {reviewClassic} from "./actions";
export const metadata={title:"Classic Movie Suggestions",robots:{index:false,follow:false}};
export default async function ReviewPage({searchParams}:{searchParams:Promise<{message?:string;error?:string;status?:string;page?:string}>}){
 const {supabase}=await requireCatalogAdmin();const p=await searchParams,page=Math.max(1,Math.min(10000,Math.floor(Number(p.page)||1))),size=25;
 const status=["submitted","reviewing","held","approved","declined","added"].includes(p.status??"")?p.status!:"active";
 let query=supabase.from("omh_classic_suggestions").select("id,title,release_year,reason,wikidata_id,status,supporter_count,movie_id",{count:"exact"}).order("supporter_count",{ascending:false}).order("created_at").order("id");
 query=status==="active"?query.in("status",["submitted","reviewing","held","approved"]):query.eq("status",status);
 const rows=await query.range((page-1)*size,page*size-1);
 const href=(n:number)=>"/admin/suggestions?"+new URLSearchParams({status,page:String(n)});
 return <main className="section"><div className="container"><Link href="/admin" className="back-link">← Administration</Link><div className="eyebrow">Curated community contributions</div><h1 className="omh-page-title">Classic Movie Suggestions</h1><p>Review member suggestions. Approval does not add a movie automatically. Review the source and import it through the existing Wikidata workflow, then mark it added to notify the submitter.</p>{p.message&&<p role="status">{p.message}</p>}{p.error&&<p role="alert">{p.error}</p>}
 <nav className="omh-library-tabs">{["active","submitted","reviewing","held","approved","declined","added"].map(x=><Link key={x} href={"/admin/suggestions?status="+x} aria-current={status===x?"page":undefined}>{x[0].toUpperCase()+x.slice(1)}</Link>)}</nav>
 {rows.error?<p role="alert">Review queue unavailable.</p>:<>{!rows.data?.length&&<p>No suggestions in this queue.</p>}{(rows.data??[]).map(r=><article className="account-card" key={r.id}><h2>{r.title} ({r.release_year})</h2><p>{r.supporter_count} supporters · {r.status}</p><p>{r.reason||"No reason supplied."}</p><p><a href={"https://www.wikidata.org/wiki/"+r.wikidata_id} target="_blank" rel="noopener noreferrer">Review source</a></p>{r.status!=="added"&&<><form action={reviewClassic} className="omh-admin-actions"><input type="hidden" name="id" value={r.id}/>{[["reviewing","Under review"],["approved","Approve"],["held","Hold"],["declined","Decline"],["added","Mark added"]].map(([value,label])=><button key={value} name="status" value={value} className="button-secondary">{label}</button>)}</form>{r.status==="approved"&&<Link className="button-primary" href={"/admin/wikidata?id="+encodeURIComponent(r.wikidata_id)}>Open existing film import workflow →</Link>}</>}{r.movie_id&&<Link href={"/movies/"+r.movie_id}>View catalog record</Link>}</article>)}<nav className="omh-admin-actions">{page>1&&<Link href={href(page-1)}>Previous</Link>}{(rows.count??0)>page*size&&<Link href={href(page+1)}>Next</Link>}</nav></>}
 </div></main>;
}
