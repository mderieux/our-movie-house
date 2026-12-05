import {publicMetadata} from "../lib/seo";
export const metadata=publicMetadata("Film Education","Learn to evaluate movies using the Our Movie House six-category rating rubric.","/education");
import Link from "next/link";
import BrandLogo from "../components/brand-logo";
import { supabase } from "../lib/supabase";
import { lenses, studySections } from "./rubric";

export default async function EducationPage() {
  const sections = [...lenses, ...studySections];
  const { data: movies, error } = await supabase.from("movies").select("id,movie_id,title,release_year").in("movie_id", sections.map(s => s.movieId));
  const byId = new Map((movies ?? []).map(m => [m.movie_id, m]));
  return <main className="account-page omh-secondary-page"><div className="account-shell">
    <header className="omh-editorial-page-head"><div><div className="eyebrow">Film Education</div><h1 className="omh-page-title">How to Watch &amp; Rate Movies</h1><p className="account-intro">Look beyond the plot and appreciate the craft of filmmaking.</p></div><div className="omh-editorial-brand"><BrandLogo variant="icon"/></div></header>
    <section className="account-card" id="INTRO">
      <h2>How Our Rating System Works</h2>
      <p>Every movie in our library is scored from 1 to 10 across six weighted categories, ending with one final question: “Would you watch this movie again? (Yes / No)”.</p>
      <p>Multiply each category score by its weight and add the results. The total is displayed to three decimal places. The watch-again answer is recorded separately and does not change the weighted score.</p>
      <p><strong>Think about:</strong> Which category do you tend to notice first when watching a classic film?</p>
      <h3>The six lenses</h3>
      {lenses.map(l=><div key={l.id} style={{margin:"12px 0"}}><div style={{display:"flex",justifyContent:"space-between",gap:12}}><a href={"#"+l.id}>{l.label}</a><strong>{l.weight}%</strong></div><div style={{height:7,background:"var(--border,#ddd)",borderRadius:4,overflow:"hidden"}}><div style={{width:l.weight+"%",height:"100%",background:"var(--burgundy,#792f3b)"}}/></div></div>)}
      <p><strong>Total: 100%</strong></p>
      <h3>Suggested scoring anchors</h3>
      <p>These are starting points for your own judgment, not rules requiring everyone to agree. Support your score with examples from the movie.</p>
      <dl><dt><strong>9–10: Exceptional</strong></dt><dd>Highly effective, distinctive work with few meaningful weaknesses.</dd><dt><strong>7–8: Strong</strong></dt><dd>Effective and engaging, with some room for improvement.</dd><dt><strong>5–6: Mixed</strong></dt><dd>Noticeable strengths and weaknesses; uneven execution.</dd><dt><strong>3–4: Weak</strong></dt><dd>Significant problems outweigh the strengths.</dd><dt><strong>1–2: Very weak</strong></dt><dd>Rarely effective in this category.</dd></dl>
      <p>Consider a movie in its historical context. A film need not match your personal taste to demonstrate excellent craft.</p>
    </section>
    {error && <p role="status">Catalog links are temporarily unavailable; the complete guide is still available below.</p>}
    {sections.map(s=>{const m=byId.get(s.movieId);return <section key={s.id} id={s.id} className="account-card" style={{marginTop:24,scrollMarginTop:100}}>
      <div className="eyebrow">{"weight" in s ? "Rubric lens · "+s.weight+"%" : s.id==="ERA-TIP"?"Era tip":"Discussion"}</div>
      <h2>{s.label}</h2>
      <h3>What to Watch For</h3><p>{s.watchFor}</p>
      <h3>Questions to Ask</h3><ul style={{paddingLeft:24,lineHeight:1.7}}>{s.questions.map(q=><li key={q}>{q}</li>)}</ul>
      <p><strong>Catalog example:</strong> {m?<Link href={"/movies/"+m.id}>{m.title} ({m.release_year})</Link>:s.movieTitle}</p>
    </section>})}
    <section className="account-card" style={{marginTop:24}}><h2>Put your learning into practice</h2><p><Link href="/awards">Explore award history and the Best Picture viewing challenge</Link></p><p>Watch a movie, discuss the six lenses, and record your own scores on its movie page.</p><Link className="button-primary" href="/movies">Explore the Movie Library</Link></section>
  </div></main>;
}
