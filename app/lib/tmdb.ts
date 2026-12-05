import "server-only";
export function tmdbLogo(){const raw=process.env.TMDB_APPROVED_LOGO_URL??"";try{const u=new URL(raw);return u.protocol==="https:"&&!u.username&&!u.password?u.href:null;}catch{return null;}}
export function tmdbReady(){return Boolean(process.env.TMDB_READ_ACCESS_TOKEN&&process.env.TMDB_LICENSE_CONFIRMED==="true"&&tmdbLogo());}
// Enable only after confirming that the public website is within the authorized license.
export function tmdbPublicReady(){return tmdbReady()&&process.env.TMDB_PUBLIC_USE_CONFIRMED==="true";}
async function get<T>(path:string,params:Record<string,string>){
 if(!tmdbReady())throw Error("TMDB integration is not configured.");
 const url=new URL("https://api.themoviedb.org/3/"+path);url.search=new URLSearchParams(params).toString();
 const r=await fetch(url,{headers:{Authorization:"Bearer "+process.env.TMDB_READ_ACCESS_TOKEN,Accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error("Movie provider request failed.");return await r.json() as T;
}
export type Hit={id:number;title:string;release_date?:string;poster_path?:string|null;adult?:boolean};
export type Details=Hit&{runtime?:number;production_companies?:{name:string}[];genres?:{name:string}[];imdb_id?:string|null;videos?:{results?:{key:string;site:string;type:string;official?:boolean;name?:string;iso_639_1?:string}[]};credits?:{cast?:{name:string;character:string}[];crew?:{name:string;job:string}[]}};
export async function searchTmdb(title:string,year:string){const r=await get<{results:Hit[]}>("search/movie",{query:title,language:"en-US",include_adult:"false",...(year?{year}:{})});return (r.results??[]).filter(x=>!x.adult&&Number.isInteger(x.id)&&x.id>0).slice(0,20);}
export async function movieTmdb(id:number){if(!Number.isSafeInteger(id)||id<1||id>2147483647)throw Error("Invalid movie ID");const d=await get<Details>("movie/"+id,{language:"en-US",append_to_response:"credits,videos"});if(d.id!==id||d.adult)throw Error("Movie unavailable");return d;}
export function posterUrl(path?:string|null){return path&&/^\/[A-Za-z0-9_.-]+$/.test(path)?"https://image.tmdb.org/t/p/w500"+path:null;}

export function productionStudio(d:Details){const names=(d.production_companies??[]).map(c=>typeof c.name==="string"?c.name.trim():"");const studio=[...new Set(names)].join("; ");return names.length&&names.every(Boolean)&&studio.length<=250?studio:null;}

export function trailerCandidates(d:Details){const rows=(d.videos?.results??[]).filter(v=>v.site==="YouTube"&&v.type==="Trailer"&&v.official===true&&typeof v.key==="string"&&/^[A-Za-z0-9_-]{11}$/.test(v.key));return [...new Map(rows.map(v=>[v.key,{key:v.key,name:typeof v.name==="string"?v.name.slice(0,150):"Trailer",language:v.iso_639_1??"",url:"https://www.youtube.com/watch?v="+v.key}])).values()].slice(0,12);}

export type TmdbRating={average:number;count:number};
export async function tmdbRating(id:number):Promise<TmdbRating|null>{
 if(!tmdbPublicReady()||!Number.isSafeInteger(id)||id<1||id>2147483647)return null;
 // Cache only the provider response for one day; do not persist external ratings in the catalog.
 const url=new URL("https://api.themoviedb.org/3/movie/"+id);url.searchParams.set("language","en-US");
 try{const r=await fetch(url,{headers:{Authorization:"Bearer "+process.env.TMDB_READ_ACCESS_TOKEN,Accept:"application/json"},next:{revalidate:86400},signal:AbortSignal.timeout(5000)});
 if(!r.ok)return null;
 const d=await r.json() as {id?:number;adult?:boolean;vote_average?:number;vote_count?:number};
 if(d.id!==id||d.adult||typeof d.vote_average!=="number"||!Number.isFinite(d.vote_average)||d.vote_average<0||d.vote_average>10||typeof d.vote_count!=="number"||!Number.isSafeInteger(d.vote_count)||d.vote_count<1)return null;
 return {average:d.vote_average,count:d.vote_count};
 }catch{return null;}
}
