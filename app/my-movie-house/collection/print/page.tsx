import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "../../../lib/supabase/server";
import {exportRows,summaryRows} from "../../../lib/collection-portability";
import PrintButton from "./print-button";
export const dynamic="force-dynamic";
export default async function PrintCollection(){const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fmy-movie-house%2Fcollection%2Fprint");let rows:unknown[][]=[];let failed=false;try{rows=summaryRows(await exportRows(s,user.id)).slice(1);}catch{failed=true;}
 return <main className="section omh-print-collection"><div className="container"><div className="omh-print-controls"><Link className="back-link" href="/my-movie-house/collection/portability">← Download &amp; Import</Link><PrintButton/></div><img src="/brand/omh-header.webp" width={300} alt="Our Movie House" style={{maxWidth:"100%",height:"auto"}}/><h1>My Movie Collection</h1><p>Private shopping checklist · Snapshot {new Date().toISOString().slice(0,10)} · {rows.length} film records</p>{failed?<p role="alert">Collection unavailable. Do not rely on this list.</p>:<table className="omh-print-table"><thead><tr><th>Movie</th><th>Year</th><th>Owned formats (copies)</th></tr></thead><tbody>{rows.map((r,i)=><tr key={i}><td>{String(r[0])}{r[2]==="personal"?" (private)":""}</td><td>{String(r[1])}</td><td>{["4K UHD","Blu-ray","DVD","Digital","VHS","LaserDisc","HD DVD","Betamax","Other"].map((f,j)=>Number(r[j+3])>0?f+" × "+r[j+3]:"").filter(Boolean).join(", ")}</td></tr>)}</tbody></table>}<p>Keep this private file secure. Ownership may change after the snapshot date.</p></div></main>;
}
