export const importColumns=["title","year","format","quantity","edition","acquired_on","distributor","barcode","location","notes"] as const;
export type ImportRow=Record<typeof importColumns[number],string>;
export type ImportResult={row:number;title:string;year:number|null;format:string;quantity:number|null;status:string;detail:string};
export function parseCollectionCsv(raw:string):ImportRow[]{
 if(raw.length>900000)throw Error("File exceeds 900 KB.");
 const text=raw.replace(/^\uFEFF/,"");const records:string[][]=[];let row:string[]=[],value="",quoted=false,closed=false;
 function cell(){row.push(value);value="";closed=false;}
 function line(){cell();if(row.some(v=>v.trim()!==""))records.push(row);row=[];if(records.length>501)throw Error("Import at most 500 data rows per file.");}
 for(let i=0;i<text.length;i++){const c=text[i];
  if(quoted){if(c==='"'){if(text[i+1]==='"'){value+='"';i++;}else{quoted=false;closed=true;}}else value+=c;continue;}
  if(c==="," ){cell();continue;}if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;line();continue;}
  if(closed)throw Error("Unexpected character after closing quote.");
  if(c==='"'){if(value!=="")throw Error("Unexpected quote in CSV field.");quoted=true;continue;}value+=c;
 }
 if(quoted)throw Error("Unclosed quoted field.");if(row.length||value||closed)line();
 if(records.length<2)throw Error("CSV needs a header and at least one data row.");
 const headers=records.shift()!.map(v=>v.trim().toLowerCase());if(new Set(headers).size!==headers.length)throw Error("Duplicate CSV headers.");
 if(!["title","year","format"].every(v=>headers.includes(v)))throw Error("Required headers: title, year, format. Quantity defaults to 1.");
 if(headers.some(v=>!importColumns.some(c=>c===v)))throw Error("Unknown column. Use the detailed CSV template.");
 return records.map((cells,i)=>{if(cells.length!==headers.length)throw Error("Data row "+(i+1)+" has the wrong number of columns.");const r=Object.fromEntries(importColumns.map(k=>[k,""])) as ImportRow;headers.forEach((h,j)=>{r[h as keyof ImportRow]=cells[j].trim();});r.quantity=r.quantity||"1";return r;});
}
