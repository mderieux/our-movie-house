export type TriviaMovie = {id:string;movie_id:string;title:string;release_year:number|null;production_studio:string|null;poster_url:string|null;genre_1?:string|null;genre_2?:string|null};
export type TriviaCredit = {movie_id:string;credit_type:string|null;character_name:string|null;name:string;photo_url:string|null};
export type Question = {id:string;movieId:string;category:string;prompt:string;options:string[];answer:string;explanation:string;difficulty:"easy"|"medium"|"hard";image?:string;sourceUrl?:string};
export type CuratedQuestion={id:string;movie_id:string;category:string;prompt:string;answer:string;distractors:string[];explanation:string;difficulty:Question['difficulty'];source_url:string};
export function shuffle<T>(items:T[]):T[]{
  const result=[...items];
  for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
  return result;
}
const clean=(s:string|null|undefined)=>s?.trim()??"";
const unique=(items:string[])=>[...new Set(items.filter(Boolean))];
export function buildQuestions(movies:TriviaMovie[],credits:TriviaCredit[],curated:CuratedQuestion[]=[]):Question[]{
  const questions:Question[]=[];
  const byMovie=new Map<string,TriviaCredit[]>();
  for(const c of credits){const list=byMovie.get(c.movie_id)??[];list.push(c);byMovie.set(c.movie_id,list);}
  const titleCounts=new Map<string,number>();
  for(const m of movies)titleCounts.set(m.title,(titleCounts.get(m.title)??0)+1);
  const label=(m:TriviaMovie)=>titleCounts.get(m.title)!>1&&m.release_year?m.title+" ("+m.release_year+")":m.title;
  const allCredits=movies.flatMap(m=>byMovie.get(m.movie_id)??[]);
  const isDirector=(c:TriviaCredit)=>clean(c.credit_type).toLowerCase()==="director";
  const isActor=(c:TriviaCredit)=>/actor|actress/i.test(clean(c.credit_type));
  const directors=unique(allCredits.filter(isDirector).map(c=>clean(c.name)));
  const actors=unique(allCredits.filter(isActor).map(c=>clean(c.name)));
  const studios=unique(movies.map(m=>clean(m.production_studio)));
  const seen=new Set<string>();
  function add(m:TriviaMovie,category:string,prompt:string,answer:string,distractors:string[],explanation:string,difficulty:Question["difficulty"]="medium",image?:string){
    if(!answer||seen.has(prompt+ (image??"")))return;
    const wrong=shuffle(unique(distractors).filter(x=>x.toLowerCase()!==answer.toLowerCase())).slice(0,3);
    if(wrong.length<3)return;
    seen.add(prompt+(image??""));
    questions.push({id:m.id+":"+questions.length,movieId:m.id,category,prompt,answer,options:shuffle([answer,...wrong]),explanation,difficulty,image});
  }
  for(const m of movies){
    const title=label(m);
    const cast=byMovie.get(m.movie_id)??[];
    if(m.release_year&&m.release_year>=1880&&m.release_year<=2100){
      const y=m.release_year;
      add(m,"Release Year","In what year was "+title+" released?",String(y),[-7,-5,-3,-2,2,3,5,7].map(d=>String(y+d)),title+" was released in "+y+".","easy");
    }
    const ds=unique(cast.filter(isDirector).map(c=>clean(c.name)));
    const castNames=unique(cast.map(c=>clean(c.name)));
    if(ds.length===1)add(m,"Directors","Who directed "+title+"?",ds[0],directors.filter(n=>!castNames.includes(n)),ds[0]+" is credited as the director of "+title+".");
    const studio=clean(m.production_studio);
    if(studio)add(m,"Studios","Which studio is listed for "+title+"?",studio,studios,title+" is listed under "+studio+".","hard");
    if(m.poster_url && /^https?:\/\//i.test(m.poster_url)) add(m,"Posters","Which movie is shown on this poster?",title,movies.filter(x=>x.id!==m.id).map(label),"This is the poster for "+title+".","easy",m.poster_url);
    for(const c of cast.filter(isActor)) if(c.photo_url && /^https?:\/\//i.test(c.photo_url)) add(m,"Portraits","Who is this performer?",clean(c.name),actors,"This is "+clean(c.name)+".","medium",c.photo_url);
    const characters=unique(cast.filter(isActor).map(c=>clean(c.character_name)).filter(n=>n.length>0&&!/^(actor|actress|director|lead|supporting|unknown|n\/a|self)$/i.test(n)));
    for(const character of characters){
      const names=unique(cast.filter(c=>isActor(c)&&clean(c.character_name)===character).map(c=>clean(c.name)));
      if(names.length!==1)continue;
      add(m,"Characters","Who played "+character+" in "+title+"?",names[0],actors.filter(n=>!castNames.includes(n)),names[0]+" is credited as "+character+" in "+title+".","hard");
    }
  }
  const allowed=new Set(movies.map(m=>m.id));
  for(const q of curated){if(!allowed.has(q.movie_id)||q.distractors.length!==3||new Set([q.answer,...q.distractors]).size!==4)continue;questions.push({id:'curated:'+q.id,movieId:q.movie_id,category:q.category,prompt:q.prompt,answer:q.answer,options:shuffle([q.answer,...q.distractors]),explanation:q.explanation,difficulty:q.difficulty,sourceUrl:q.source_url});}
  return shuffle(questions);
}
