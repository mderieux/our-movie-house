"use client";
import {useState,useEffect,useRef} from "react";
import Link from "next/link";
import {buildQuestions,shuffle,type Question,type TriviaMovie,type TriviaCredit,type CuratedQuestion} from "./questions";
import {filterGenres,genreOptions} from "./genres";
type Team={id:number;name:string;score:number};
type FamilyPool={id:string;name:string;movieIds:string[]};
type Props={movies:TriviaMovie[];credits:TriviaCredit[];curated:CuratedQuestion[];curatedError:boolean;ratedIds:string[];isSignedIn:boolean;ratingError:boolean;familyPools:FamilyPool[];storageKey:string};
type Game={id:string;teams:Team[];questions:Question[];used:string[];total:number;index:number;current:Question|null;selected:string|null;phase:"board"|"question"|"answer"|"finished";deadline:number|null;points:number;wager:number;timedOut:boolean;mode:string;scope:string;seconds:number;bonus:boolean};
type Result={id:string;date:string;scope:string;mode:string;teams:Team[];rounds:number};
export default function TriviaGame({movies,credits,curated,curatedError,ratedIds,isSignedIn,ratingError,familyPools,storageKey}:Props){
 const [names,setNames]=useState(["Team 1","Team 2"]);
 const [scope,setScope]=useState("all");
 const [selectedGenres,setSelectedGenres]=useState<string[]|null>(null);
 const [custom,setCustom]=useState<string[]>([]);
 const [search,setSearch]=useState("");
 const [rounds,setRounds]=useState("5");
 const [difficulty,setDifficulty]=useState("mixed");
 const [visual,setVisual]=useState(true);
 const [historyOnly,setHistoryOnly]=useState(false);
 const [seconds,setSeconds]=useState("30");
 const [bonus,setBonus]=useState(true);
 const [mode,setMode]=useState("classic");
 const [game,setGame]=useState<Game|null>(null);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [remaining,setRemaining]=useState(0);
 const [history,setHistory]=useState<Result[]>([]);
 const [loaded,setLoaded]=useState(false);
 const [storageError,setStorageError]=useState(false);
 const [fullscreen,setFullscreen]=useState(false);
 const [wager,setWager]=useState("0");
 const [tv,setTv]=useState(false);
 const root=useRef<HTMLDivElement>(null);
 const key="omh-trivia-v2:"+storageKey;
 useEffect(()=>{
   try{const raw=localStorage.getItem(key);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setHistory(parsed);}}
   catch{setStorageError(true);}
   setLoaded(true);
 },[key]);
 useEffect(()=>{
   function changed(){setFullscreen(document.fullscreenElement===root.current);}
   document.addEventListener("fullscreenchange",changed);
   return()=>document.removeEventListener("fullscreenchange",changed);
 },[]);
 function score(prev:Game,choice:string|null,timedOut=false):Game{
   if(prev.phase!=="question"||!prev.current)return prev;
   if(choice!==null&&!prev.current.options.includes(choice))return prev;
   const expired=prev.deadline!==null&&Date.now()>=prev.deadline;
   if(expired){choice=null;timedOut=true;}
   const correct=choice===prev.current.answer;
   const turn=prev.index%prev.teams.length;
   return {...prev,selected:choice,timedOut,deadline:null,phase:"answer",teams:prev.teams.map((t,i)=>i!==turn?t:{...t,score:t.score+(correct?prev.points+prev.wager:-prev.wager)})};
 }
 useEffect(()=>{
   if(game?.phase!=="question"||game.deadline===null)return;
   const deadline=game.deadline,id=game.id,index=game.index;
   const tick=()=>{const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));setRemaining(left);if(left===0)setGame(prev=>prev&&prev.id===id&&prev.index===index?score(prev,null,true):prev);};
   tick();const timer=window.setInterval(tick,200);return()=>window.clearInterval(timer);
 },[game?.id,game?.index,game?.phase,game?.deadline]);
 useEffect(()=>{
   if(!loaded||game?.phase!=="finished")return;
   const entry:Result={id:game.id,date:new Date().toISOString(),scope:game.scope,mode:game.mode,teams:game.teams,rounds:game.total/game.teams.length};
   setHistory(old=>old.some(r=>r.id===entry.id)?old:[entry,...old].slice(0,100));
 },[game,loaded]);
 useEffect(()=>{if(loaded)try{localStorage.setItem(key,JSON.stringify(history));}catch{setStorageError(true);}},[history,loaded,key]);
 const selectedIds=scope==="rated"?ratedIds:scope==="custom"?custom:familyPools.find(f=>"family:"+f.id===scope)?.movieIds;
 const availableGenres=genreOptions(movies);
 const genrePool=filterGenres(movies,selectedGenres);
 const pool=scope==="all"?genrePool:genrePool.filter(m=>selectedIds?.includes(m.id));
 const genreLabel=selectedGenres===null?"All genres":availableGenres.filter(g=>selectedGenres.includes(g.id)).map(g=>g.label).join(", ")||"No genres";
 const scopeName=scope==="all"?"All movies":scope==="rated"?"My rated movies":scope==="custom"?"Custom collection":familyPools.find(f=>"family:"+f.id===scope)?.name??"Family watchlist";
 function openQuestion(prev:Game,q:Question,stake=0):Game{
   const bonusTurn=prev.bonus&&(Math.floor(prev.index/prev.teams.length)+1)%5===0;
   const points=(prev.mode==="board"?(q.difficulty==="easy"?100:q.difficulty==="medium"?200:300):1)*(bonusTurn?2:1);
   return {...prev,current:q,used:[...prev.used,q.id],selected:null,phase:"question",deadline:prev.seconds?Date.now()+prev.seconds*1000:null,points,wager:stake,timedOut:false};
 }
 function start(){
   if(selectedGenres!==null&&selectedGenres.length===0){setError("Select at least one genre or choose All genres.");return;}
   if(!pool.length){setError("No movies match this collection and genre selection. Choose more genres or another collection.");return;}
   const requested=Number(rounds);
   if(!Number.isSafeInteger(requested)||requested<1){setError("Choose a positive whole number of questions per team.");return;}
   const normalized=names.map(n=>n.trim());
   if(normalized.some(n=>!n)||new Set(normalized.map(n=>n.toLowerCase())).size!==names.length){setError("Give every player or team a different name.");return;}
   const qs=shuffle(buildQuestions(pool,credits,curated).filter(q=>(!historyOnly||!!q.sourceUrl)&&(difficulty==="mixed"||q.difficulty===difficulty)&&(visual||!q.image)));
   const available=Math.floor(qs.length/names.length);
   if(!available){setError("Not enough unique questions for every team. Select more movies or genres, mixed difficulty, or fewer teams.");return;}
   const actual=Math.min(available,requested);
   setNotice(actual<requested?"Reduced to "+actual+" rounds so every team receives the same number of unique questions.":"");
   setError("");setWager("0");
   const next:Game={id:globalThis.crypto?.randomUUID?.()??Date.now().toString()+Math.random(),teams:normalized.map((name,id)=>({id,name,score:0})),questions:qs,used:[],total:actual*names.length,index:0,current:null,selected:null,phase:"board",deadline:null,points:0,wager:0,timedOut:false,mode,scope:scopeName+" · "+genreLabel,seconds:Number(seconds),bonus};
   setGame(mode==="classic"?openQuestion(next,qs[0]):next);
 }
 function choose(q:Question){
   setGame(prev=>{
     if(!prev||prev.phase!=="board"||prev.used.includes(q.id))return prev;
     const team=prev.teams[prev.index%prev.teams.length];
     const bonusTurn=prev.bonus&&(Math.floor(prev.index/prev.teams.length)+1)%5===0;
     const stake=bonusTurn?Math.min(Math.max(0,Math.floor(Number(wager)||0)),Math.max(0,team.score)):0;
     return openQuestion(prev,q,stake);
   });setWager("0");
 }
 function next(){
   setWager("0");setGame(prev=>{
     if(!prev||prev.phase!=="answer")return prev;
     if(prev.index+1===prev.total)return {...prev,phase:"finished",deadline:null};
     const advanced:Game={...prev,index:prev.index+1,phase:"board",current:null,deadline:null,selected:null};
     if(prev.mode==="board")return advanced;
     const q=prev.questions.find(q=>!prev.used.includes(q.id));
     return q?openQuestion(advanced,q):{...prev,phase:"finished"};
   });
 }
 function reset(){setGame(null);setError("");setNotice("");setWager("0");}
 async function toggleFullscreen(){
   try{if(document.fullscreenElement)await document.exitFullscreen();else if(root.current?.requestFullscreen)await root.current.requestFullscreen();else setTv(v=>!v);}
   catch{setTv(v=>!v);}
 }
 const team=game?.teams[game.index%game.teams.length];
 const round=game?Math.floor(game.index/game.teams.length)+1:0;
 const totalRounds=game?game.total/game.teams.length:0;
 const ranked=game?[...game.teams].sort((a,b)=>b.score-a.score||a.id-b.id):[];
 const winners=ranked.filter(t=>t.score===ranked[0]?.score);
 const championship=new Map<string,{name:string;games:number;wins:number}>();
 for(const result of history){if(result.teams.length<2)continue;const high=Math.max(...result.teams.map(t=>t.score));for(const t of result.teams){const k=t.name.toLowerCase();const row=championship.get(k)??{name:t.name,games:0,wins:0};row.games++;if(t.score===high&&result.teams.filter(x=>x.score===high).length===1)row.wins++;championship.set(k,row);}}
 const categories=[...new Set(game?.questions.map(q=>q.category)??[])];
 const question=game?.current;
 const isBonus=Boolean(game?.bonus&&round%5===0);
 const visibleMovies=genrePool.filter(m=>m.title.toLowerCase().includes(search.toLowerCase())).sort((a,b)=>a.title.localeCompare(b.title));
 return <div ref={root} className={"omh-trivia-game"+(tv||fullscreen?" omh-trivia-tv":"")} style={{background:"var(--background,#fffdf8)",color:"var(--foreground,#222)",padding:fullscreen||tv?24:0,overflowY:fullscreen?"auto":undefined,...(tv&&!fullscreen?{position:"fixed",inset:0,zIndex:1000,overflowY:"auto"}:{})}}>
  <div style={{display:"flex",flexWrap:"wrap",gap:10,marginBottom:16}}><button className="button-secondary" onClick={toggleFullscreen}>{fullscreen?"Exit Full Screen":"Full Screen"}</button><button className="button-secondary" onClick={()=>setTv(v=>!v)}>{tv?"Exit TV Layout":"TV Layout"}</button></div>
  {!game?<><section className="account-card"><h2>Set up your game</h2><form className="account-form" onSubmit={e=>{e.preventDefault();start();}}>
   <label htmlFor="trivia-scope">Movie collection</label><select id="trivia-scope" value={scope} onChange={e=>{setScope(e.target.value);setError("");}}>
   <option value="all">All movies ({movies.length})</option><option value="rated" disabled={!isSignedIn||ratingError||!ratedIds.length}>Only movies I have rated ({ratedIds.length})</option><option value="custom">Choose individual movies</option>{familyPools.map(f=><option key={f.id} value={"family:"+f.id}>{f.name} — family watchlist ({f.movieIds.length})</option>)}</select>
   {!isSignedIn?<p><Link href="/login?next=%2Ftrivia">Sign in</Link> for rated movies and family watchlists.</p>:ratingError?<p role="alert">Your rated movies could not be loaded.</p>:null}
   <fieldset className="omh-trivia-genres"><legend>Movie genres</legend><p>Choose all genres or one or more specific genres. Movies matching either recorded genre are included, within your chosen collection.</p><label className="omh-trivia-genre-all"><input type="radio" name="genreMode" checked={selectedGenres===null} onChange={()=>{setSelectedGenres(null);setError("");}}/> All genres</label><label className="omh-trivia-genre-all"><input type="radio" name="genreMode" checked={selectedGenres!==null} onChange={()=>{setSelectedGenres([]);setError("");}}/> Choose genres</label>{selectedGenres!==null&&<><div className="omh-trivia-genre-actions"><button type="button" className="button-secondary" onClick={()=>{setSelectedGenres(availableGenres.map(g=>g.id));setError("");}}>Select all listed genres</button><button type="button" className="button-secondary" onClick={()=>{setSelectedGenres([]);setError("");}}>Clear genres</button></div><div className="omh-trivia-genre-grid">{availableGenres.map(g=><label key={g.id}><input type="checkbox" checked={selectedGenres.includes(g.id)} onChange={e=>{const checked=e.target.checked;setSelectedGenres(old=>checked?[...new Set([...(old??[]),g.id])]:(old??[]).filter(id=>id!==g.id));setError("");}}/>{g.label}</label>)}</div></>}</fieldset>
   {scope==="custom"&&<><label htmlFor="trivia-search">Search movies to select ({custom.length} selected)</label><input id="trivia-search" type="search" enterKeyHint="search" onKeyDown={e=>{if(e.key==="Enter")e.preventDefault()}} value={search} onChange={e=>setSearch(e.target.value)}/><div style={{display:"flex",gap:10,flexWrap:"wrap"}}><button type="button" className="button-secondary" onClick={()=>setCustom(old=>[...new Set([...old,...visibleMovies.map(m=>m.id)])])}>Select matching movies</button><button type="button" className="button-secondary" onClick={()=>setCustom([])}>Clear selection</button></div><div style={{maxHeight:250,overflowY:"auto",border:"1px solid var(--border)",padding:12}}>{visibleMovies.map(m=><label key={m.id} style={{display:"flex",gap:8,alignItems:"center",padding:5}}><input type="checkbox" style={{width:"auto"}} checked={custom.includes(m.id)} onChange={e=>setCustom(old=>e.target.checked?[...old,m.id]:old.filter(id=>id!==m.id))}/>{m.title} ({m.release_year??"Unknown year"})</label>)}</div></>}
   <p aria-live="polite">{pool.length} movies eligible for questions · {genreLabel}.</p>
   <label htmlFor="trivia-mode">Game mode</label><select id="trivia-mode" value={mode} onChange={e=>setMode(e.target.value)}><option value="classic">Classic — random questions</option><option value="board">Category board — choose category and points</option></select>
   <label htmlFor="trivia-difficulty">Difficulty</label><select id="trivia-difficulty" value={difficulty} onChange={e=>setDifficulty(e.target.value)}><option value="mixed">Mixed</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select>
   <label htmlFor="trivia-timer">Time per question</label><select id="trivia-timer" value={seconds} onChange={e=>setSeconds(e.target.value)}>{[0,10,15,30,45,60,90].map(n=><option key={n} value={n}>{n===0?"No timer":n+" seconds"}</option>)}</select>
   {curatedError?<p role="status">Film-history questions are temporarily unavailable; standard trivia remains available.</p>:<label style={{display:"flex",gap:10,alignItems:"center"}}><input type="checkbox" checked={historyOnly} onChange={e=>setHistoryOnly(e.target.checked)}/> Film history and behind-the-scenes questions only ({curated.filter(q=>pool.some(m=>m.id===q.movie_id)).length} available for selected movies)</label>}
   <label style={{display:"flex",gap:10,alignItems:"center"}}><input type="checkbox" style={{width:"auto"}} checked={visual} onChange={e=>setVisual(e.target.checked)}/> Include poster and portrait questions</label>
   <label style={{display:"flex",gap:10,alignItems:"center"}}><input type="checkbox" style={{width:"auto"}} checked={bonus} onChange={e=>setBonus(e.target.checked)}/> Double points every fifth round (optional wagers in board mode)</label>
   <h3>Players or teams</h3>{names.map((name,i)=><div className="omh-trivia-team-entry" key={i} style={{display:"flex",gap:10}}><input aria-label={"Player or team "+(i+1)} value={name} maxLength={60} required onChange={e=>setNames(old=>old.map((n,j)=>j===i?e.target.value:n))}/><button type="button" className="button-secondary" disabled={names.length===1} onClick={()=>setNames(old=>old.filter((_,j)=>i!==j))}>Remove</button></div>)}
   <button type="button" className="button-secondary" onClick={()=>setNames(old=>{let n=old.length+1;while(old.includes("Team "+n))n++;return [...old,"Team "+n];})}>＋ Add Player or Team</button>
   <label htmlFor="trivia-rounds">Questions per team</label><input id="trivia-rounds" inputMode="numeric" type="number" min={1} step={1} value={rounds} onChange={e=>setRounds(e.target.value)} required/>
   {error&&<p role="alert" className="account-alert account-error">{error}</p>}<button className="button-primary account-submit" type="submit">Start Trivia Battle</button>
  </form></section>
  <section className="account-card" style={{marginTop:24}}><h2>Game History &amp; Home Championship</h2><p className="detail-muted">Results are stored on this browser for this account or guest. Use the same team names to track wins. No cloud or family-wide synchronization.</p>{storageError&&<p role="alert">Local storage is unavailable; results may not persist.</p>}{!history.length?<p>No completed games yet.</p>:<><h3>Championship standings</h3>{[...championship.values()].sort((a,b)=>b.wins-a.wins||a.name.localeCompare(b.name)).map(t=><p key={t.name}>{t.name} — {t.wins} wins / {t.games} games</p>)}<h3>Recent games</h3>{history.slice(0,20).map(r=><details key={r.id} style={{padding:"10px 0",borderBottom:"1px solid var(--border)"}}><summary>{new Date(r.date).toLocaleDateString()} · {r.scope} · {r.mode}</summary>{[...r.teams].sort((a,b)=>b.score-a.score).map(t=><p key={t.id}>{t.name}: {t.score} points</p>)}</details>)}<button className="button-secondary" style={{marginTop:16}} onClick={()=>{if(window.confirm("Delete local game history?"))setHistory([]);}}>Clear History</button></>}</section></>:game.phase==="finished"?<section className="account-card"><div className="eyebrow">Final results</div><h2>{game.teams.length===1?"Game complete!":winners.length===1?winners[0].name+" wins!":"It's a tie!"}</h2>{ranked.map(t=><p key={t.id} style={{display:"flex",justifyContent:"space-between",padding:12,borderBottom:"1px solid var(--border)"}}><strong>{t.name}</strong><strong>{t.score} points</strong></p>)}<div style={{display:"flex",gap:10,flexWrap:"wrap"}}><button className="button-primary" onClick={start}>Play Again</button><button className="button-secondary" onClick={reset}>Change Settings / History</button></div></section>:<>
  {notice&&<p role="status">{notice}</p>}<section className="account-card" style={{marginBottom:20}}>
  <div className="eyebrow">Round {round} of {totalRounds} · Question {game.index+1} of {game.total}</div><h2>{team?.name}'s turn</h2>{isBonus&&<p><strong>Bonus round — double points!</strong></p>}
  {game.phase==="board"?<><p>Choose an available category and point value.</p>{isBonus&&<label>Optional wager (up to {Math.max(0,team?.score??0)} points)<input type="number" min={0} max={Math.max(0,team?.score??0)} value={wager} onChange={e=>setWager(e.target.value)}/><small>Correct answers win the wager; incorrect answers or timeouts lose it.</small></label>}
  <div className="omh-trivia-board" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(135px,1fr))",gap:12,marginTop:16}}>{categories.map(c=><div key={c}><h3 style={{fontSize:16,minHeight:42}}>{c}</h3>{(["easy","medium","hard"] as const).map((d,i)=>{const q=game.questions.find(q=>q.category===c&&q.difficulty===d&&!game.used.includes(q.id));return <button key={d} disabled={!q} className="button-primary" style={{width:"100%",marginBottom:8,opacity:q?1:0.35,minHeight:64}} onClick={()=>q&&choose(q)}>{(i+1)*100*(isBonus?2:1)}</button>})}</div>)}</div></>:question&&<>
   <p>{question.category} · {question.difficulty} · {game.points} points{game.wager?" + "+game.wager+" wager":""}</p>{game.phase==="question"&&game.deadline!==null&&<div role="timer" style={{fontSize:30,fontWeight:700,color:remaining<=5?"#a22":"var(--burgundy)"}}>{remaining}s</div>}
   <h3 style={{fontSize:tv||fullscreen?"clamp(26px,4vw,54px)":"clamp(20px,3vw,32px)",margin:"16px 0"}}>{question.prompt}</h3>
   {question.image&&<img key={question.id} src={question.image} alt="Trivia image clue" style={{display:"block",maxHeight:tv||fullscreen?"36vh":300,maxWidth:"100%",objectFit:"contain",margin:"0 auto 20px"}} onError={e=>{e.currentTarget.style.display="none";}}/>}
   <div className="omh-trivia-answers" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(240px,100%),1fr))",gap:12}}>{question.options.map((choice,i)=>{const reveal=game.phase==="answer",correct=reveal&&choice===question.answer,wrong=reveal&&choice===game.selected&&!correct;return <button key={choice} disabled={reveal} className="button-secondary" style={{textAlign:"left",whiteSpace:"normal",minHeight:64,padding:18,fontSize:tv||fullscreen?"clamp(18px,2vw,30px)":undefined,opacity:1,...(correct?{background:"#245b3b",color:"white"}:wrong?{background:"#922d36",color:"white"}:{})}} onClick={()=>setGame(p=>p?score(p,choice):p)}>{String.fromCharCode(65+i)}. {choice}{correct?" ✓":wrong?" ✗":""}</button>})}</div>
   {game.phase==="question"?<button className="button-secondary" style={{marginTop:16}} onClick={()=>setGame(p=>p?score(p,null):p)}>Skip Question</button>:<div aria-live="polite" style={{marginTop:16}}><h3>{game.selected===question.answer?"Correct! +"+(game.points+game.wager)+" points":game.timedOut?"Time's up!":game.selected===null?"Skipped":"Not quite!"}</h3><p>{question.explanation}</p>{question.sourceUrl&&<p><a href={question.sourceUrl} target="_blank" rel="noopener noreferrer">Read the source ↗</a></p>}<div style={{display:"flex",gap:10,flexWrap:"wrap"}}><button className="button-primary" onClick={next}>{game.index+1===game.total?"See Results":"Next Turn"}</button><Link className="button-secondary" href={"/movies/"+question.movieId} target="_blank" rel="noreferrer">View Movie</Link></div></div>}
  </>}
  </section><section className="account-card"><h2>Scoreboard</h2><div className="omh-trivia-scoreboard" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(125px,1fr))",gap:12}}>{game.teams.map(t=><div key={t.id} style={{border:t.id===team?.id?"2px solid var(--burgundy)":"1px solid var(--border)",padding:12,borderRadius:4,overflowWrap:"anywhere"}}><strong>{t.name}</strong><strong style={{display:"block",fontSize:28}}>{t.score}</strong></div>)}</div><button className="button-secondary" style={{marginTop:16}} onClick={()=>{if(window.confirm("End game and discard scores?"))reset();}}>End Game</button></section>
  </>}
 </div>;
}
