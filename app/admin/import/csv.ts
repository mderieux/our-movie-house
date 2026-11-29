export type ImportMovie={title:string;release_year:number;runtime_minutes:number|null;genre_1:string|null;genre_2:string|null};
export const columns=["title","release_year","runtime_minutes","genre_1","genre_2"];
export function parseMovieCsv(input:string):{rows:ImportMovie[];errors:string[]}{
 if(input.length>200000)return {rows:[],errors:["CSV must be under 200,000 characters."]};
 const records:string[][]=[];let row:string[]=[];let field="";let quoted=false;let closed=false;let started=false;
 const pushField=()=>{row.push(field);field="";closed=false;started=false;};
 const pushRow=()=>{pushField();if(row.some(v=>v.trim()))records.push(row);row=[];};
 const source=input.replace(/^\uFEFF/,"");
 for(let i=0;i<source.length;i++){
  const c=source[i];
  if(quoted){if(c==='"'){if(source[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}
  if(c===','){pushField();continue;}
  if(c==="\r"||c==="\n"){if(c==="\r"&&source[i+1]==="\n")i++;pushRow();continue;}
  if(closed)return {rows:[],errors:["Unexpected text after a closing quote."]};
  if(c==='"'){if(started)return {rows:[],errors:["Unexpected quote in an unquoted field."]};quoted=true;started=true;}else{field+=c;started=true;}
 }
 if(quoted)return {rows:[],errors:["An opening quote is not closed."]};if(row.length||field||started||closed)pushRow();
 const header=records.shift()?.map(v=>v.trim().toLowerCase())??[];
 if(header.length!==columns.length||columns.some(c=>!header.includes(c)))return {rows:[],errors:["Required headers: "+columns.join(", ")]};
 if(records.length<1||records.length>200)return {rows:[],errors:["Include 1–200 nonblank data records."]};
 const rows:ImportMovie[]=[];const errors:string[]=[];const seen=new Set<string>();
 records.forEach((r,i)=>{
  const prefix="Record "+(i+2)+": ";
  if(r.length!==header.length){errors.push(prefix+"wrong number of columns.");return;}
  const get=(key:string)=>r[header.indexOf(key)].trim();const title=get("title"),year=get("release_year"),runtime=get("runtime_minutes"),g1=get("genre_1"),g2=get("genre_2");
  if(!title||title.length>250||!/^\d{4}$/.test(year)||Number(year)<1880||Number(year)>new Date().getFullYear()+10||(runtime&&(!/^\d+$/.test(runtime)||Number(runtime)<1||Number(runtime)>10000))||g1.length>100||g2.length>100){errors.push(prefix+"invalid title, year, runtime or genre.");return;}
  const key=title.toLowerCase()+"|"+year;if(seen.has(key)){errors.push(prefix+"duplicate title/year.");return;}seen.add(key);
  rows.push({title,release_year:Number(year),runtime_minutes:runtime?Number(runtime):null,genre_1:g1||null,genre_2:g2||null});
 });
 return {rows,errors};
}
