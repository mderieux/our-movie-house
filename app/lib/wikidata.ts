import "server-only";
const qidPattern=/^Q[1-9][0-9]{0,11}$/;
export const validQid=(v:string)=>qidPattern.test(v);
const agent="OurMovieHouse/1.0 (https://our-movie-house.vercel.app)";
async function api<T>(host:"www.wikidata.org"|"commons.wikimedia.org",params:Record<string,string>):Promise<T>{
 const u=new URL("https://"+host+"/w/api.php");u.search=new URLSearchParams({format:"json",formatversion:"2",maxlag:"5",...params}).toString();
 const r=await fetch(u,{headers:{"User-Agent":agent,Accept:"application/json"},signal:AbortSignal.timeout(10000),cache:"no-store",redirect:"error"});
 if(!r.ok)throw Error("Wikimedia request failed");const body=await r.json();if(body.error)throw Error("Wikimedia API unavailable");return body as T;
}
type Value={id?:string;time?:string;precision?:number;amount?:string;unit?:string;calendarmodel?:string}|string;
type Claim={rank:string;qualifiers?:Record<string,{snaktype:string;datavalue?:{value:Value}}[]>;mainsnak:{snaktype:string;datavalue?:{value:Value}}};
type Item={id:string;missing?:boolean;labels?:Record<string,{value:string}>;claims?:Record<string,Claim[]>};
export type SearchHit={id:string;label:string;description?:string};
function values(item:Item,p:string):Value[]{const c=(item.claims?.[p]??[]).filter(x=>x.rank!=="deprecated"&&x.mainsnak.snaktype==="value"&&x.mainsnak.datavalue);const ranked=c.some(x=>x.rank==="preferred")?c.filter(x=>x.rank==="preferred"):c;return ranked.map(x=>x.mainsnak.datavalue!.value);}
function ids(item:Item,p:string){return [...new Set(values(item,p).flatMap(v=>typeof v!=="string"&&v.id&&validQid(v.id)?[v.id]:[]))];}
async function entities(qids:string[],props="labels|claims"){const filtered=[...new Set(qids)].filter(validQid).slice(0,50);if(!filtered.length)return {} as Record<string,Item>;const d=await api<{entities:Record<string,Item>}>("www.wikidata.org",{action:"wbgetentities",ids:filtered.join("|"),props,languages:"en",languagefallback:"1"});return d.entities??{};}
export async function searchFilms(q:string):Promise<SearchHit[]>{if(validQid(q))return [{id:q,label:q,description:"Review exact item"}];const d=await api<{search:SearchHit[]}>("www.wikidata.org",{action:"wbsearchentities",search:q.slice(0,200),language:"en",uselang:"en",type:"item",limit:"20"});return (d.search??[]).filter(x=>validQid(x.id));}
function year(item:Item){const years=values(item,"P577").flatMap(v=>{if(typeof v==="string"||!v.time||(v.precision??0)<9)return [];const m=/^\+(\d{4})-/.exec(v.time);const n=Number(m?.[1]);return Number.isInteger(n)&&n>=1880&&n<=new Date().getFullYear()+10?[n]:[];});return years.length?Math.min(...years):null;}
function runtime(item:Item){const n=values(item,"P2047").flatMap(v=>{if(typeof v==="string"||!v.amount)return [];const a=Number(v.amount);const unit=v.unit?.split("/").pop();const minutes=unit==="Q7727"?a:unit==="Q11574"?a/60:unit==="Q25235"?a*60:NaN;return Number.isFinite(minutes)&&minutes>=1&&minutes<=10000?[Math.round(minutes)]:[];});return n.length&&n.every(x=>x===n[0])?n[0]:null;}
async function filmType(item:Item){let current=ids(item,"P31");const seen=new Set<string>();for(let depth=0;depth<4&&current.length;depth++){if(current.includes("Q11424"))return true;current=current.filter(x=>!seen.has(x)).slice(0,40);current.forEach(x=>seen.add(x));const types=await entities(current,"claims");current=[...new Set(Object.values(types).flatMap(x=>ids(x,"P279")))];}return false;}
export async function filmDetails(id:string){
 if(!validQid(id))throw Error("Invalid item");const item=(await entities([id]))[id];if(!item||item.missing||!item.labels?.en?.value||!await filmType(item))throw Error("Not a confirmed film item");
 const genreIds=ids(item,"P136").slice(0,12),directorIds=ids(item,"P57").slice(0,8),castIds=ids(item,"P161").slice(0,20);
 const castClaims=(item.claims?.P161??[]).filter(c=>c.rank!=="deprecated"&&c.mainsnak.snaktype==="value");
 const characterIds=(qid:string)=>[...new Set(castClaims.filter(c=>typeof c.mainsnak.datavalue?.value==="object"&&c.mainsnak.datavalue.value.id===qid).flatMap(c=>(c.qualifiers?.P453??[]).flatMap(q=>{const v=q.datavalue?.value;return q.snaktype==="value"&&typeof v==="object"&&v.id&&validQid(v.id)?[v.id]:[];})))];
 const characterLabels=await entities(castIds.flatMap(characterIds),"labels");
 const characterName=(qid:string)=>{const keys=characterIds(qid);const names=keys.map(k=>characterLabels[k]?.labels?.en?.value);return keys.length===1&&names[0]&&names[0].length<=250?names[0]:null;};
 const studioIds=ids(item,"P272").slice(0,20);const studioLabels=await entities(studioIds,"labels");const studioNames=studioIds.map(k=>studioLabels[k]?.labels?.en?.value?.trim());const studio=studioIds.length&&studioNames.every(Boolean)?[...new Set(studioNames)].join("; "):"";
 const labels=await entities([...genreIds,...directorIds,...castIds],"labels");const names=(list:string[])=>list.flatMap(k=>labels[k]?.labels?.en?.value?[labels[k].labels!.en.value]:[]);
 const images=[...values(item,"P3383"),...values(item,"P18")].filter((x):x is string=>typeof x==="string"&&x.length<250);
 return {id,title:item.labels.en.value,year:year(item),runtime:runtime(item),studio:studio&&studio.length<=250?studio:null,genres:names(genreIds),directors:names(directorIds),cast:names(castIds),credits:[...directorIds.map(qid=>({qid,role:"Director" as const})),...castIds.map(qid=>({qid,role:"Performer" as const}))].flatMap(c=>labels[c.qid]?.labels?.en?.value?[{...c,name:labels[c.qid].labels!.en.value,character:c.role==="Performer"?characterName(c.qid):null}]:[]),images:[...new Set(images)].slice(0,3)};
}
type ImageInfo={url?:string;thumburl?:string;descriptionurl?:string;mime?:string;extmetadata?:Record<string,{value:string}>};
const cleanText=(v:string|undefined)=>(v??"").replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/\s+/g," ").trim().slice(0,1000);
const allowedLicenses:Record<string,string>={"CC BY 2.0":"https://creativecommons.org/licenses/by/2.0/","CC BY-SA 2.0":"https://creativecommons.org/licenses/by-sa/2.0/","CC BY 2.5":"https://creativecommons.org/licenses/by/2.5/","CC BY-SA 2.5":"https://creativecommons.org/licenses/by-sa/2.5/","CC0":"https://creativecommons.org/publicdomain/zero/1.0/","CC BY 3.0":"https://creativecommons.org/licenses/by/3.0/","CC BY 4.0":"https://creativecommons.org/licenses/by/4.0/","CC BY-SA 3.0":"https://creativecommons.org/licenses/by-sa/3.0/","CC BY-SA 4.0":"https://creativecommons.org/licenses/by-sa/4.0/"};
function approvedImageUrl(raw:string|undefined){try{const u=new URL(raw??"");return u.protocol==="https:"&&u.hostname==="upload.wikimedia.org"&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&u.pathname.startsWith("/wikipedia/commons/")?u.href:null;}catch{return null;}}
export async function commonsReview(filename:string){
 const name=filename.replace(/^File:/i,"").trim();if(!name||name.length>250||/[|\x00-\x1f]/.test(name))throw Error("Invalid Commons filename");
 const data=await api<{query?:{pages?:{title:string;missing?:boolean;imageinfo?:ImageInfo[]}[]}}>("commons.wikimedia.org",{action:"query",titles:"File:"+name,prop:"imageinfo",iiprop:"url|mime|extmetadata",iiurlwidth:"480",iiextmetadatalanguage:"en",iiextmetadatafilter:"LicenseShortName|LicenseUrl|Artist|Credit|Restrictions|AttributionRequired|Attribution|Permission"});
 const page=data.query?.pages?.[0],info=page?.imageinfo?.[0];if(!page||page.missing||!info||!page.title.startsWith("File:"))return null;
 const m=info.extmetadata??{},reportedLicense=cleanText(m.LicenseShortName?.value)||"Unknown",license=reportedLicense==="CC0 1.0"?"CC0":/^(public domain|PDM|public domain mark)$/i.test(reportedLicense)?"Public domain":reportedLicense,licenseUrl=license==="Public domain"?"https://creativecommons.org/publicdomain/mark/1.0/":allowedLicenses[license]??"",restricted=Boolean(cleanText(m.Restrictions?.value));
 const actualUrl=(m.LicenseUrl?.value??"").trim().replace(/^http:/,"https:").replace(/\/?$/,"/");
 const url=approvedImageUrl(info.thumburl??info.url);const artist=cleanText(m.Artist?.value),credit=cleanText(m.Credit?.value),attribution=cleanText(m.Attribution?.value);
 const candidate=Boolean(licenseUrl&&(actualUrl===licenseUrl||(license==="Public domain"&&(!m.LicenseUrl?.value||actualUrl===licenseUrl)))&&url&&["image/jpeg","image/png","image/webp"].includes(info.mime??"")&&!restricted);
 return {filename:page.title,source:"https://commons.wikimedia.org/wiki/"+encodeURIComponent(page.title.replaceAll(" ","_")),license,licenseUrl,candidate,restricted,url,artist,credit,attribution};
}
export async function searchCommons(q:string){
 const text=q.trim().slice(0,180);if(!text)return [];
 const r=await api<{query?:{search?:{title:string}[]}}>("commons.wikimedia.org",{action:"query",list:"search",srsearch:text,srnamespace:"6",srlimit:"10"});
 return (r.query?.search??[]).map(x=>x.title).filter(x=>x.startsWith("File:"));
}

function lifeDate(item:Item,property:string){
 const dates=values(item,property).flatMap(v=>{
  if(typeof v==="string"||!v.time||(v.precision??0)<9)return [];
  const match=/^\+(\d{4})-(\d{2})-(\d{2})T/.exec(v.time);if(!match)return [];
  const year=Number(match[1]);if(year<1000||year>new Date().getFullYear())return [];
  const date=match.slice(1).join("-");
  const valid=(v.precision??0)>=11&&v.calendarmodel?.endsWith("/Q1985727")&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date;
  return [{year,date:valid?date:null}];
 });
 if(!dates.length||dates.some(x=>x.year!==dates[0].year))return {year:null,date:null};
 const exact=[...new Set(dates.flatMap(x=>x.date?[x.date]:[]))];
 return {year:dates[0].year,date:exact.length===1?exact[0]:null};
}
export async function personDetails(id:string){
 if(!validQid(id))throw Error("Invalid item");const item=(await entities([id]))[id];
 if(!item||item.missing||!item.labels?.en?.value||!ids(item,"P31").includes("Q5"))throw Error("Not a confirmed human");
 const occupations=ids(item,"P106").slice(0,20);const labels=await entities(occupations,"labels");
 const birth=lifeDate(item,"P569"),death=lifeDate(item,"P570");
 if(birth.year!==null&&death.year!==null&&death.year<birth.year)throw Error("Conflicting life dates");
 if(birth.date&&death.date&&death.date<birth.date)throw Error("Conflicting life dates");
 return {id,name:item.labels.en.value,birth,death,occupations:occupations.flatMap(k=>labels[k]?.labels?.en?.value?[labels[k].labels!.en.value]:[]),images:values(item,"P18").filter((v):v is string=>typeof v==="string"&&v.length<250).slice(0,3)};
}

export async function filmAwardCandidates(id:string){
 if(!validQid(id))throw Error("Invalid film item");
 const item=(await entities([id]))[id];
 if(!item||item.missing||!await filmType(item))throw Error("Not a confirmed film item");
 const claims=["P166","P1411"].flatMap(property=>(item.claims?.[property]??[]).filter(c=>c.rank!=="deprecated"&&c.mainsnak.snaktype==="value").flatMap(c=>{
  const v=c.mainsnak.datavalue?.value;
  if(typeof v!=="object"||!v.id||!validQid(v.id))return [];
  const years=[...new Set((c.qualifiers?.P585??[]).flatMap(q=>{const t=q.datavalue?.value;if(q.snaktype!=="value"||typeof t!=="object"||!t.time||(t.precision??0)<9)return [];const n=Number(/^\+(\d{4})-/.exec(t.time)?.[1]);return Number.isInteger(n)&&n>=1880&&n<=new Date().getFullYear()?[n]:[];}))];
  return [{qid:v.id,result:property==="P166"?"Won":"Nominated",year:years.length===1?years[0]:null}];
 })).slice(0,40);
 const labels=await entities(claims.map(c=>c.qid),"labels");
 return [...new Map(claims.map(c=>[c.qid+"|"+c.result+"|"+c.year,{...c,label:labels[c.qid]?.labels?.en?.value??c.qid,source:"https://www.wikidata.org/wiki/"+id,awardSource:"https://www.wikidata.org/wiki/"+c.qid}])).values()];
}
