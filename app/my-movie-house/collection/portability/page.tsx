import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "../../../lib/supabase/server";
import ImportForm from "./import-form";
export const dynamic="force-dynamic";
export default async function Portability(){const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fmy-movie-house%2Fcollection%2Fportability");
 return <main className="section"><div className="container"><Link href="/my-movie-house/collection" className="back-link">← My Movie Library</Link><h1 className="omh-page-title">Download &amp; Import My Collection</h1><p className="account-intro">Keep a copy on your phone or open it in Excel or Google Sheets. Downloads contain your private collection and should be stored securely.</p><section className="account-card"><h2>Downloads</h2><div className="omh-link-grid"><a href="/my-movie-house/collection/download?type=summary">CSV — one row per film, formats and quantities →</a><a href="/my-movie-house/collection/download?type=detail">CSV — detailed edition records →</a><Link href="/my-movie-house/collection/print">Printable shopping checklist / Save as PDF →</Link></div><p>Excel and Google Sheets can open or import CSV files. The detailed export includes private notes and locations. Formula-like text is escaped for spreadsheet safety. The summary file is for browsing, not re-import.</p></section><ImportForm/></div></main>;
}
