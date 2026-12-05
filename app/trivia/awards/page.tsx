import Link from "next/link";
import {loadAwards,awardOrganization} from "../../lib/awards";
import {createClient} from "../../lib/supabase/server";
import {filterGenres,genreOptions,type GenreMovie} from "../genres";
type AwardMovie=GenreMovie&{id:string;title:string};
export default async function AwardTrivia({searchParams}:{searchParams:Promise<{mode?:string;genre?:string|string[]}>}){
 const params=await searchParams;
 const selected=params.mode==="selected"?(Array.isArray(params.genre)?params.genre:typeof params.genre==="string"?[params.genre]:[]).slice(0,100):null;
 const {awards,failed}=await loadAwards();const s=await createClient();
 const movies:AwardMovie[]=[];let movieError=false;
 for(let offset=0;;offset+=500){const {data,error}=await s.from("movies").select("id,title,genre_1,genre_2").order("id").range(offset,offset+499);if(error){movieError=true;break;}movies.push(...((data??[]) as AwardMovie[]));if(!data||data.length<500)break;}
 const options=genreOptions(movies);
 const filtered=filterGenres(movies,selected);
 const titles=new Map<string,string>(filtered.map(m=>[m.id,m.title] as const));
 const questions=awards.filter(a=>a.result==="Won"&&a.recipient&&titles.has(a.movie_id)&&awards.filter(b=>b.movie_id===a.movie_id&&b.organization===a.organization&&b.event_year===a.event_year&&b.category===a.category&&b.result==="Won").length===1).slice(0,50);
 return <main className="account-page omh-award-trivia-page"><div className="account-shell"><Link href="/learn" className="back-link">← Learn &amp; Play</Link><p><Link href="/trivia">Play Trivia Battle →</Link></p><h1>Awards Trivia</h1><p>Test your knowledge of recorded film awards. Say your answer before revealing it.</p>{!movieError&&<section className="account-card"><h2>Movie genres</h2><p>{selected===null?"All genres":"Selected genres: "+(options.filter(g=>selected.includes(g.id)).map(g=>g.label).join(", ")||"None")} · {questions.length} questions available (up to 50).</p><form method="get" action="/trivia/awards" className="account-form"><input type="hidden" name="mode" value="selected"/><fieldset className="omh-trivia-genres"><legend>Choose one or more genres</legend><p>Movies matching either recorded genre are eligible.</p><div className="omh-trivia-genre-grid">{options.map(g=><label key={g.id}><input type="checkbox" name="genre" value={g.id} defaultChecked={selected?.includes(g.id)??false}/>{g.label}</label>)}</div></fieldset><div className="omh-home-links"><button type="submit" className="button-primary">Apply genres</button><Link href="/trivia/awards" className="button-secondary">All genres</Link></div></form></section>}{failed||movieError?<p>Questions temporarily unavailable.</p>:questions.length===0?<p>No questions match your selection. Choose more genres or return to All genres.</p>:questions.map((a,i)=><section className="account-card" key={a.id}><h2>Question {i+1}</h2><p>Who won {a.category} for {titles.get(a.movie_id)} at the {a.event_year} {awardOrganization(a.organization)}?</p><details><summary>Reveal answer</summary><p>{a.recipient}</p><Link href={"/movies/"+a.movie_id}>Explore the film</Link></details></section>)}</div></main>;
}
