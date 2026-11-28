"use client";
import { useState } from "react";
import Link from "next/link";
import { buildQuestions, shuffle, type Question, type TriviaMovie, type TriviaCredit } from "./questions";

type Team={id:number;name:string;score:number};
type Props={movies:TriviaMovie[];credits:TriviaCredit[];ratedIds:string[];isSignedIn:boolean;ratingError:boolean};
type Game={teams:Team[];questions:Question[];index:number;selected:string|null;phase:"question"|"answer"|"finished"};
export default function TriviaGame({movies,credits,ratedIds,isSignedIn,ratingError}:Props){
  const [names,setNames]=useState(["Team 1","Team 2"]);
  const [scope,setScope]=useState<"all"|"rated">("all");
  const [rounds,setRounds]=useState("5");
  const [game,setGame]=useState<Game|null>(null);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const ratedSet=new Set(ratedIds);
  const pool=scope==="rated"?movies.filter(m=>ratedSet.has(m.id)):movies;
  function start(){
    const requested=Number(rounds);
    if(!Number.isSafeInteger(requested)||requested<1){setError("Choose a positive whole number of questions per player or team.");return;}
    if(names.some(n=>!n.trim())){setError("Give each player or team a name.");return;}
    const questions=buildQuestions(pool,credits);
    const available=Math.floor(questions.length/names.length);
    if(!available){setError("There are not enough unique questions for every team. Choose a larger movie collection or fewer teams.");return;}
    const actual=Math.min(requested,available);
    setNotice(actual<requested?"The number of rounds was reduced to "+actual+" so everyone gets the same number of unique questions.":"");
    setError("");
    setGame({teams:names.map((name,id)=>({id,name:name.trim(),score:0})),questions:shuffle(questions).slice(0,actual*names.length),index:0,selected:null,phase:"question"});
  }
  function answer(choice:string|null){
    setGame(prev=>{
      if(!prev||prev.phase!=="question")return prev;
      const q=prev.questions[prev.index];
      if(choice!==null&&!q.options.includes(choice))return prev;
      const turn=prev.index%prev.teams.length;
      return {...prev,selected:choice,phase:"answer",teams:prev.teams.map((t,i)=>i===turn&&choice===q.answer?{...t,score:t.score+1}:t)};
    });
  }
  function next(){
    setGame(prev=>!prev||prev.phase!=="answer"?prev:prev.index+1>=prev.questions.length?{...prev,phase:"finished"}:{...prev,index:prev.index+1,selected:null,phase:"question"});
  }
  function reset(){setGame(null);setError("");setNotice("");}
  function leave(){if(window.confirm("End this game and discard the current scores?"))reset();}
  if(!game)return <section className="account-card">
    <h2>Set up your game</h2>
    <form className="account-form" onSubmit={e=>{e.preventDefault();start();}}>
      <label htmlFor="trivia-scope">Movie collection</label>
      <select id="trivia-scope" value={scope} onChange={e=>{setScope(e.target.value==="rated"?"rated":"all");setError("");}}>
        <option value="all">All movies ({movies.length})</option>
        <option value="rated" disabled={!isSignedIn||ratingError||ratedIds.length===0}>Only movies I have rated ({movies.filter(m=>ratedSet.has(m.id)).length})</option>
      </select>
      {!isSignedIn?<p className="detail-muted"><Link href="/login?next=%2Ftrivia">Sign in</Link> to play with your rated movies.</p>:ratingError?<p role="alert">Your rated movies could not be loaded. You can still play with all movies.</p>:!ratedIds.length?<p className="detail-muted">Rate a movie to unlock your personal collection.</p>:null}
      <h3>Players or teams</h3><p>Add one person for solo play or as many teams as your question pool supports. Everyone plays on this device.</p>
      {names.map((name,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:10}}>
        <input aria-label={"Player or team "+(i+1)} value={name} maxLength={60} required onChange={e=>setNames(old=>old.map((n,j)=>j===i?e.target.value:n))}/>
        <button type="button" className="button-secondary" disabled={names.length===1} onClick={()=>setNames(old=>old.filter((_,j)=>i!==j))}>Remove</button>
      </div>)}
      <button type="button" className="button-secondary" onClick={()=>setNames(old=>[...old,"Team "+(old.length+1)])}>＋ Add Player or Team</button>
      <label htmlFor="trivia-rounds">Questions per player or team</label>
      <input id="trivia-rounds" type="number" min={1} step={1} required value={rounds} onChange={e=>setRounds(e.target.value)}/>
      <p className="detail-muted">Each correct answer earns one point. Turns rotate automatically. Questions are drawn without repeating a prompt during the game.</p>
      {error&&<p role="alert" className="account-alert account-error">{error}</p>}
      <button className="button-primary account-submit" type="submit">Start Trivia Battle</button>
    </form>
  </section>;
  const question=game.questions[game.index];
  const team=game.teams[game.index%game.teams.length];
  const round=Math.floor(game.index/game.teams.length)+1;
  const totalRounds=game.questions.length/game.teams.length;
  const ranked=[...game.teams].sort((a,b)=>b.score-a.score||a.id-b.id);
  if(game.phase==="finished"){
    const winners=ranked.filter(t=>t.score===ranked[0].score);
    return <section className="account-card">
      <div className="eyebrow">Final results</div><h2>{game.teams.length===1?"Game complete!":winners.length===1?winners[0].name+" wins!":"It's a tie!"}</h2>
      <p>{game.teams.length===1?"You scored "+ranked[0].score+" out of "+totalRounds+".":winners.map(t=>t.name).join(" and ")+" finished with "+ranked[0].score+" points."}</p>
      {ranked.map(t=><div key={t.id} style={{display:"flex",justifyContent:"space-between",padding:"14px 0",borderBottom:"1px solid var(--border)"}}><strong>{t.name}</strong><strong>{t.score} / {totalRounds}</strong></div>)}
      <div style={{display:"flex",flexWrap:"wrap",gap:12,marginTop:24}}><button className="button-primary" onClick={start}>Play Again</button><button className="button-secondary" onClick={reset}>Change Game Settings</button></div>
    </section>;
  }
  return <>
    {notice&&<p role="status" className="account-alert account-success">{notice}</p>}
    <section className="account-card" style={{marginBottom:24}}>
      <div className="eyebrow">Round {round} of {totalRounds} · Question {game.index+1} of {game.questions.length}</div>
      <h2>{team.name}'s turn</h2>
      <div style={{height:8,background:"var(--background)",borderRadius:4,overflow:"hidden",margin:"16px 0"}}><div style={{width:((game.index+(game.phase==="answer"?1:0))/game.questions.length*100)+"%",height:"100%",background:"var(--burgundy)"}}/></div>
      <p className="detail-muted">{question.category}</p><h3 style={{fontSize:"clamp(20px,4vw,30px)",margin:"16px 0",lineHeight:1.35}}>{question.prompt}</h3>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(240px,100%),1fr))",gap:12}}>
        {question.options.map((choice,i)=>{
          const reveal=game.phase==="answer",correct=reveal&&choice===question.answer,wrong=reveal&&choice===game.selected&&!correct;
          return <button type="button" key={choice} disabled={reveal} className="button-secondary" onClick={()=>answer(choice)} style={{textAlign:"left",whiteSpace:"normal",padding:18,minHeight:64,opacity:1,...(correct?{background:"#245b3b",color:"#fff",borderColor:"#245b3b"}:wrong?{background:"#922d36",color:"#fff",borderColor:"#922d36"}:{})}}>{String.fromCharCode(65+i)}. {choice}{correct?" ✓":wrong?" ✗":""}</button>;
        })}
      </div>
      {game.phase==="question"?<button className="button-secondary" style={{marginTop:20}} onClick={()=>answer(null)}>Skip Question</button>:<div aria-live="polite" style={{marginTop:20}}>
        <h3>{game.selected===question.answer?"Correct! +1 point":game.selected===null?"Question skipped":"Not quite!"}</h3>
        <p>{question.explanation}</p>
        <div style={{display:"flex",flexWrap:"wrap",gap:12,marginTop:16}}><button className="button-primary" onClick={next}>{game.index+1===game.questions.length?"See Final Results":"Next Question"}</button><Link className="button-secondary" href={"/movies/"+question.movieId} target="_blank" rel="noreferrer">View Movie (new tab)</Link></div>
      </div>}
    </section>
    <section className="account-card"><h2>Scoreboard</h2><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:12}}>
      {game.teams.map(t=><div key={t.id} style={{padding:16,border:t.id===team.id?"2px solid var(--burgundy)":"1px solid var(--border)",borderRadius:4,overflowWrap:"anywhere"}}><small>{t.id===team.id?"CURRENT TURN":"PLAYER / TEAM"}</small><strong style={{display:"block"}}>{t.name}</strong><strong style={{display:"block",fontSize:28,color:"var(--burgundy)"}}>{t.score}</strong></div>)}
    </div><button className="button-secondary" style={{marginTop:20}} onClick={leave}>End Game</button></section>
  </>;
}
