import {publicMetadata} from "../lib/seo";
export const metadata=publicMetadata("Global Top 100 Movies","Discover the highest-rated films in the Our Movie House community.","/rankings");
import Link from "next/link";
import {loadLibrary,topCommunity} from "../lib/library";
import RankedFilms from "../components/ranked-films";
export default async function Rankings(){
  let movies:Awaited<ReturnType<typeof loadLibrary>>=[];let failed=false;
  try{movies=await loadLibrary();}catch{failed=true;}
  const ranked=topCommunity(movies);
  return <main className="section"><div className="container"><Link href="/" className="back-link">← Home</Link><div className="eyebrow">Our community</div><h1 className="omh-page-title">Global Top 100</h1><p className="account-intro">Ranked by community average using our six-category rating rubric. Each film needs ratings from at least three distinct members, regardless of individual sharing settings. Test accounts are excluded; ties are broken by rating count, then title.</p>{failed?<p role="alert">Rankings are temporarily unavailable.</p>:<><p className="collection-count">{ranked.length} qualifying films</p>{ranked.length?<RankedFilms films={ranked} ranked/>:<p>No films currently have ratings from at least three different members. Rankings will appear as more members rate movies.</p>}</>}<nav className="omh-link-grid" aria-label="Related movie rankings"><Link href="/movies">Browse and rate movies →</Link><Link href="/my-movie-house/rankings">My Movie Rankings →</Link></nav><p><Link className="button-secondary" href="/rankings/people">Actor &amp; Director Rankings →</Link></p><p className="omh-section-note"><Link href="/education">Learn how our ratings work →</Link></p></div></main>;
}
