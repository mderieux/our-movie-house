import Link from "next/link";
import {loadAwards,awardOrganization} from "../../lib/awards";
import {createClient} from "../../lib/supabase/server";
export default async function AwardTrivia(){
 const {awards,failed}=await loadAwards();const s=await createClient();
 const titles=new Map<string,string>();let movieError=false;
 for(let offset=0;;offset+=500){const {data,error}=await s.from("movies").select("id,title").order("id").range(offset,offset+499);if(error){movieError=true;break;}for(const m of data??[])titles.set(m.id,m.title);if(!data||data.length<500)break;}
 const questions=awards.filter(a=>a.result==="Won"&&a.recipient&&titles.has(a.movie_id)&&awards.filter(b=>b.movie_id===a.movie_id&&b.organization===a.organization&&b.event_year===a.event_year&&b.category===a.category&&b.result==="Won").length===1).slice(0,50);
 return <main className="account-page omh-award-trivia-page"><div className="account-shell"><Link href="/trivia" className="back-link">← Trivia Battle</Link><h1>Awards Trivia</h1><p>Test your knowledge of recorded film awards. Say your answer before revealing it.</p>{failed||movieError?<p>Questions temporarily unavailable.</p>:questions.length===0?<p>No questions available yet.</p>:questions.map((a,i)=><section className="account-card" key={a.id}><h2>Question {i+1}</h2><p>Who won {a.category} for {titles.get(a.movie_id)} at the {a.event_year} {awardOrganization(a.organization)}?</p><details><summary>Reveal answer</summary><p>{a.recipient}</p><Link href={"/movies/"+a.movie_id}>Explore the film</Link></details></section>)}</div></main>;
}
