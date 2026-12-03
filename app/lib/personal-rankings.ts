type RankableFilm={id:string;title:string;release_year:number|null};
export function personalRankMap(movies:readonly RankableFilm[],ratings:Readonly<Record<string,number>>):Map<string,number>{
 const rated=movies.filter(m=>ratings[m.id]!=null&&Number.isFinite(Number(ratings[m.id]))).sort((a,b)=>Number(ratings[b.id])-Number(ratings[a.id])||a.title.localeCompare(b.title)||(a.release_year??0)-(b.release_year??0)||a.id.localeCompare(b.id));
 return new Map(rated.map((m,i)=>[m.id,i+1] as const));
}
