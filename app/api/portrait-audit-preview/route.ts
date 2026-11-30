import {createClient} from "../../lib/supabase/server";
export const dynamic="force-dynamic";
export const maxDuration=60;
const agent="OurMovieHouse/1.0 (https://our-movie-house.vercel.app; public historical image attribution review)";
async function api(host:string,params:Record<string,string>){
 const u=new URL("https://"+host+"/w/api.php");u.search=new URLSearchParams({format:"json",formatversion:"2",maxlag:"5",...params}).toString();
 const r=await fetch(u,{headers:{"User-Agent":agent,"Api-User-Agent":agent,Accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error(host+" status "+r.status);
 const body=await r.json();if(body.error)throw Error(host+" "+String(body.error.code));return body;
}
type Person={name:string;birth_year:number|null;death_year:number|null;photo_url:string|null;wikidata_id:string|null;id:string};
const norm=(s:string)=>s.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
const clean=(s:unknown)=>String(s??"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim().slice(0,1200);
const chunks=<T,>(a:T[],n:number)=>Array.from({length:Math.ceil(a.length/n)},(_,i)=>a.slice(i*n,i*n+n));
const values=(e:any,p:string)=>(e?.claims?.[p]??[]).filter((c:any)=>c.rank!=="deprecated"&&c.mainsnak?.snaktype==="value").map((c:any)=>c.mainsnak?.datavalue?.value);
const years=(e:any,p:string)=>values(e,p).filter((v:any)=>v?.precision>=9&&/^\+\d{4}-/.test(v.time)).map((v:any)=>Number(v.time.slice(1,5)));
export async function GET(request:Request){
 const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"};
 const s=await createClient();
 const {data:{user},error:authError}=await s.auth.getUser();
 if(authError||!user)return Response.json({error:"Sign in required"},{status:401,headers});
 const {data:admin,error:adminError}=await s.from("omh_catalog_admins").select("user_id").eq("user_id",user.id).maybeSingle();
 if(adminError||!admin)return Response.json({error:"Administrator required"},{status:403,headers});
 const n=Number(new URL(request.url).searchParams.get("offset")??"0");
 if(!Number.isInteger(n)||n<0||n>10000)return Response.json({error:"Invalid offset"},{status:400,headers});
 try{

 const kind=new URL(request.url).searchParams.get("kind")??"person";
 if(kind!=="movie"&&kind!=="person")return Response.json({error:"Invalid record type"},{status:400,headers});
 const size=kind==="movie"?20:50;
 const response=kind==="movie"
  ?await s.from("movies").select("id,title,release_year,poster_url,wikidata_id").is("commons_image_credit",null).order("title").order("id").range(n,n+size-1)
  :await s.from("people").select("id,name,birth_year,death_year,photo_url,wikidata_id").is("commons_image_credit",null).order("name").order("id").range(n,n+size-1);
 if(response.error)throw Error("Catalog read: "+response.error.message);
 const people=(response.data??[]).map(row=>"title" in row?{id:row.id,name:row.title,birth_year:row.release_year,death_year:null,photo_url:row.poster_url,wikidata_id:row.wikidata_id}:row) as Person[];
 const titles=(p:Person)=>kind==="movie"?[p.name+" ("+p.birth_year+" film)",p.name+" (film)",p.name]:[p.name];
 const pageMap=new Map<string,string[]>();
 for(const batch of chunks(people,kind==="movie"?15:20)){
  const w=await api("en.wikipedia.org",{action:"query",titles:[...new Set(batch.flatMap(titles))].join("|"),redirects:"1",prop:"pageprops",ppprop:"wikibase_item|disambiguation"});
  const q=w.query??{};const aliases=new Map<string,string>();
  for(const a of [...(q.normalized??[]),...(q.redirects??[])])aliases.set(a.from,a.to);
  for(const p of batch){const ids=titles(p).flatMap(title=>{let t=title;for(let i=0;i<5&&aliases.has(t);i++)t=aliases.get(t)!;const page=(q.pages??[]).find((x:any)=>x.title===t);return page?.pageprops?.wikibase_item&&!Object.hasOwn(page.pageprops,"disambiguation")?[String(page.pageprops.wikibase_item)]:[];});pageMap.set(p.id,[...new Set(ids)]);}
 }
 const qids=(p:Person)=>[...new Set([p.wikidata_id,...(pageMap.get(p.id)??[])].filter((v):v is string=>typeof v==="string"&&/^Q[1-9][0-9]{0,11}$/.test(v)))];
 const ids=[...new Set(people.flatMap(qids))];
 const entities:Record<string,any>={};
 for(const batch of chunks(ids,25)){const d=await api("www.wikidata.org",{action:"wbgetentities",ids:batch.join("|"),props:"labels|aliases|descriptions|claims",languages:"en"});Object.assign(entities,d.entities??{});}
 const matches=people.map(p=>{
  const options=qids(p).map(qid=>{
   const e=entities[qid];const label=e?.labels?.en?.value??"";const desc=e?.descriptions?.en?.value??"";
   const nameOK=[label,...(e?.aliases?.en??[]).map((a:any)=>a.value)].some(x=>norm(x)===norm(p.name));
   const birth=years(e,kind==="movie"?"P577":"P569"),death=kind==="movie"?[]:years(e,"P570");
   const typeOK=kind==="movie"?values(e,"P31").some((x:any)=>x?.id==="Q11424")||(/\bfilm\b/i.test(desc)&&values(e,"P57").length>0):values(e,"P31").some((x:any)=>x?.id==="Q5")&&/actor|actress|film|cinema|screenwriter|director|dancer|producer|performer|comedian|choreograph|writer/i.test(desc);
   const yearOK=p.birth_year!==null&&birth.length>0&&(kind==="movie"?Math.min(...birth)===p.birth_year:birth.every((x:number)=>x===p.birth_year));
   const identity=!!e&&nameOK&&typeOK&&yearOK&&(!p.death_year||!death.length||death.every((x:number)=>x===p.death_year));
   return {qid,e,label,desc,birth,death,identity};
  });
  const confirmed=options.filter(x=>x.identity);
  const selected=confirmed.length===1?confirmed[0]:undefined;
  const images=selected?[...new Set(values(selected.e,kind==="movie"?"P3383":"P18").filter((v:any)=>typeof v==="string"&&v.length<=250))].slice(0,2) as string[]:[];
  return {id:p.id,name:p.name,year:p.birth_year,existing:!!p.photo_url,qid:selected?.qid,label:selected?.label??"",desc:selected?.desc??"",birth:selected?.birth??[],death:selected?.death??[],identity:!!selected,images};
 });
 const filenames=[...new Set(matches.flatMap(p=>p.images))];const fileMap=new Map<string,any>();
 for(const batch of chunks(filenames,20)){
  const d=await api("commons.wikimedia.org",{action:"query",titles:batch.map(x=>"File:"+x).join("|"),redirects:"1",prop:"imageinfo|categories",cllimit:"max",iiprop:"url|mime|extmetadata",iiurlwidth:"320",iiextmetadatalanguage:"en",iiextmetadatafilter:"LicenseShortName|LicenseUrl|Artist|Credit|Restrictions|AttributionRequired|Attribution|Permission|DateTimeOriginal|ImageDescription|ObjectName"});
  const q=d.query??{};const aliases=new Map<string,string>();
  for(const a of [...(q.normalized??[]),...(q.redirects??[])])aliases.set(a.from,a.to);
  for(const name of batch){let t="File:"+name;for(let i=0;i<5&&aliases.has(t);i++)t=aliases.get(t)!;const p=(q.pages??[]).find((x:any)=>x.title===t);const i=p?.imageinfo?.[0];if(!i||!/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//.test(i.url??""))continue;const m=i.extmetadata??{};const read=(k:string)=>clean(m[k]?.value);fileMap.set(name,{filename:p.title.replace(/^File:/,""),url:i.url,preview:i.thumburl,source:i.descriptionurl,license:read("LicenseShortName"),licenseUrl:read("LicenseUrl"),author:read("Artist"),credit:read("Credit"),restrictions:read("Restrictions"),permission:read("Permission"),date:read("DateTimeOriginal"),description:read("ImageDescription"),attribution:read("Attribution"),mime:i.mime,categories:(p.categories??[]).map((c:any)=>c.title).filter((c:string)=>/PD |Public domain|copyright|license|licence|restriction|permission|CC-BY|CC BY/i.test(c)).slice(0,20)});}
 }
 return Response.json({offset:n,batchSize:size,kind,scanned:people.length,matched:matches.filter(x=>x.identity).length,candidates:matches.filter(x=>x.identity&&x.images.some(f=>fileMap.has(f))).map(({images,...m})=>({...m,files:images.map(x=>fileMap.get(x)).filter(Boolean)})),exceptions:matches.filter(x=>!x.identity||!x.images.length||!x.images.some(f=>fileMap.has(f))).map(({id,name,year,existing,label,birth,death,identity,images})=>({id,name,year,existing,label,birth,death,reason:!identity?"Identity mismatch or unresolved":images.length?"Commons file metadata unavailable":kind==="movie"?"No dedicated poster property (P3383)":"No P18 image"}))},{headers});
 }catch(e){console.error("Image discovery failed",e instanceof Error?e.message:"Unknown error");return Response.json({error:"Image discovery source unavailable; retry later"},{status:502,headers});}
}
