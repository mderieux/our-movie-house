import {publicMetadata} from "../lib/seo";
export const metadata=publicMetadata("Cinema Timeline","Explore movies chronologically by decade, with genre and rating filters.","/timeline");
import Link from "next/link";
import {loadLibrary,loadOwnRatings} from "../lib/library";
import Timeline from "./timeline";
export default async function TimelinePage(){
 const [catalog,own]=await Promise.allSettled([loadLibrary(),loadOwnRatings()]);
 return <main className="section omh-timeline-page"><div className="container"><Link className="back-link" href="/">← Home</Link><div className="eyebrow">A journey through time</div><h1 className="omh-page-title">Cinema Timeline</h1><p className="account-intro">Travel through the decades, explore the films in our collection and follow your own journey through cinema history.</p>
 {catalog.status==="rejected"?<p role="alert">The film timeline is temporarily unavailable.</p>:<><p className="detail-muted">Community scores require at least three eligible member ratings. Personal scores are visible only to you.</p>{own.status==="rejected"&&<p role="alert">Your personal ratings could not be loaded.</p>}<Timeline movies={catalog.value.map(m=>({id:m.id,title:m.title,release_year:m.release_year,poster_url:m.poster_url,genre_1:m.genre_1,genre_2:m.genre_2,communityScore:m.communityScore}))} ratings={own.status==="fulfilled"?own.value.ratings:{}} signedIn={own.status==="fulfilled"&&Boolean(own.value.user)}/></>}
 </div></main>;
}
