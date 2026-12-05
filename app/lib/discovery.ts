import type {LibraryMovie} from "./library";
const compare=(a:LibraryMovie,b:LibraryMovie)=>a.title.localeCompare(b.title)||a.id.localeCompare(b.id);
export function starterFilms(eligible:LibraryMovie[],limit=6){
 const pool=[...eligible].sort((a,b)=>(b.communityScore??0)-(a.communityScore??0)||b.communityCount-a.communityCount||compare(a,b));
 const picked:LibraryMovie[]=[],decades=new Set<number>(),genres=new Set<string>();
 for(const film of pool){const era=film.release_year==null?null:Math.floor(film.release_year/10)*10;const gs=[film.genre_1,film.genre_2].filter((g):g is string=>!!g);if((era!==null&&!decades.has(era))||gs.some(g=>!genres.has(g))){picked.push(film);if(era!==null)decades.add(era);gs.forEach(g=>genres.add(g));}if(picked.length>=limit)return picked;}
 for(const film of pool)if(!picked.some(m=>m.id===film.id)){picked.push(film);if(picked.length>=limit)break;}
 return picked;
}
export function discoveryGenres(m:LibraryMovie){return [...new Set([m.genre_1,m.genre_2].filter((g):g is string=>typeof g==="string"&&g.trim().length>0))];}
export function personalizedFilms(films:LibraryMovie[],ratings:Record<string,number>,watched:Set<string>,saved:Set<string>,day=Math.floor(Date.now()/86400000)){
 const rated=films.filter(m=>ratings[m.id]!=null);
 const unseen=films.filter(m=>ratings[m.id]==null&&!watched.has(m.id)).sort(compare);
 const stats=new Map<string,{sum:number;count:number}>();
 for(const m of rated)for(const g of discoveryGenres(m)){const v=stats.get(g)??{sum:0,count:0};v.sum+=ratings[m.id];v.count++;stats.set(g,v);}
 const matches=(m:LibraryMovie)=>discoveryGenres(m).filter(g=>{const v=stats.get(g);return v&&v.sum/v.count>=7;});
 const affinity=(m:LibraryMovie)=>{const gs=matches(m);return gs.length?gs.reduce((sum,g)=>{const v=stats.get(g)!;return sum+v.sum/v.count;},0)/gs.length:0;};
 const recommended=unseen.filter(m=>matches(m).length).sort((a,b)=>affinity(b)-affinity(a)||(b.communityScore??0)-(a.communityScore??0)||compare(a,b)).slice(0,6);
 const starter=starterFilms(unseen);
 const watchlist=unseen.filter(m=>saved.has(m.id));
 const candidates=watchlist.length?watchlist:recommended.length?recommended:starter;
 const dailyPick=candidates.length?candidates[day%candidates.length]:null;
 const reason=watchlist.length?"From your watchlist":recommended.length?"Matches your tastes":"Explore a catalog film you haven't rated or logged";
 return {recommended,starter,watchlist,dailyPick,reason,matches,unseen};
}
