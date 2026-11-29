import "server-only";
export const REGISTRY_URL="https://www.loc.gov/programs/national-film-preservation-board/film-registry/complete-national-film-registry-listing/";
export type RegistryEntry={title:string;releaseYear:number;inductionYear:number};
export function normalizeTitle(title:string){return title.normalize("NFKC").toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g," ").trim();}
function decode(value:string){return value.replace(/<[^>]*>/g," ").replace(/&(?:amp|quot|apos|nbsp|rsquo|lsquo|mdash|ndash);|&#(?:x[0-9a-f]+|[0-9]+);/gi,m=>{const map:Record<string,string>={"&amp;":"&","&quot;":'"',"&apos;":"'","&nbsp;":" ","&rsquo;":"’","&lsquo;":"‘","&mdash;":"—","&ndash;":"–"};if(map[m.toLowerCase()])return map[m.toLowerCase()];const raw=m.slice(2,-1),num=raw[0]?.toLowerCase()==="x"?parseInt(raw.slice(1),16):Number(raw);return Number.isInteger(num)&&num>0&&num<=0x10ffff?String.fromCodePoint(num):" ";}).replace(/\s+/g," ").trim();}
export function parseRegistry(html:string):RegistryEntry[]{
 const entries:RegistryEntry[]=[];
 for(const table of html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)){
  const rows=[...table[0].matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)].map(r=>[...r[0].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c=>decode(c[1])));
  const head=rows.findIndex(row=>row.some(c=>/film title/i.test(c))&&row.some(c=>/year of release/i.test(c))&&row.some(c=>/year inducted/i.test(c)));
  if(head<0)continue;
  const t=rows[head].findIndex(c=>/film title/i.test(c)),r=rows[head].findIndex(c=>/year of release/i.test(c)),i=rows[head].findIndex(c=>/year inducted/i.test(c));
  for(const row of rows.slice(head+1)){const title=row[t],release=row[r],induction=row[i];if(!title||!/^\d{4}$/.test(release??"")||!/^\d{4}$/.test(induction??""))continue;const releaseYear=Number(release),inductionYear=Number(induction);if(releaseYear>=1880&&inductionYear>=1989&&inductionYear<=new Date().getFullYear()&&releaseYear<=inductionYear)entries.push({title,releaseYear,inductionYear});}
 }
 const unique=[...new Map(entries.map(r=>[normalizeTitle(r.title)+"|"+r.releaseYear+"|"+r.inductionYear,r])).values()];
 if(unique.length<500)throw Error("Official listing not reliably parsed");return unique;
}
export async function registryEntries(){const r=await fetch(REGISTRY_URL,{headers:{"User-Agent":"OurMovieHouse/1.0 (https://our-movie-house.vercel.app)",Accept:"text/html"},next:{revalidate:3600},signal:AbortSignal.timeout(12000),redirect:"error"});if(!r.ok)throw Error("Official listing unavailable");return parseRegistry(await r.text());}
export function registryMatch(entries:RegistryEntry[],title:string,year:number|null){const matches=entries.filter(r=>r.releaseYear===year&&normalizeTitle(r.title)===normalizeTitle(title));return matches.length===1?matches[0]:null;}
