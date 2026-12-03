import Link from "next/link";
import {createClient,getRenderUser} from "../lib/supabase/server";
import {EventTime} from "../events/EventTime";
type Entry={member_id:string;member_name:string;movie_id:string;movie_title:string;score:number;occurred_at:string};
export default async function ConnectionActivity({limit=12}:{limit?:number}){
 const s=await createClient();
 const {data:{user}}=await getRenderUser();
 if(!user)return null;
 const {data,error}=await s.rpc("omh_recent_connection_ratings",{p_limit:limit});
 const rows=(data??[]) as Entry[];
 return <section className="omh-dashboard-section omh-connection-activity" id="connection-activity"><div className="omh-section-heading"><h2>Recent activity from your connections</h2><Link className="button-secondary" href="/profile#activity-privacy">Activity privacy →</Link></div><p className="omh-section-note">Recent ratings from the last 30 days, shared by current friends or family members who have opted in and whose rating privacy settings permit you to see them.</p>{error?<p role="status">Activity is temporarily unavailable.</p>:rows.length===0?<p>No shared rating activity yet. <Link href="/friends">Find friends</Link> to connect with other movie lovers.</p>:<div className="omh-activity-list">{rows.map(row=><article className="account-card omh-activity-entry" key={row.member_id+":"+row.movie_id}><div><p><Link href={"/members/"+row.member_id}>{row.member_name}</Link> rated <Link href={"/movies/"+row.movie_id}>{row.movie_title}</Link></p><small><EventTime value={row.occurred_at}/></small></div><strong className="omh-activity-score" aria-label={Number(row.score).toFixed(3)+" out of 10"}>{Number(row.score).toFixed(3)}</strong></article>)}</div>}</section>;
}
