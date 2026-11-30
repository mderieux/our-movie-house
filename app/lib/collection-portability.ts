import {createClient} from "./supabase/server";
import {ownershipFormats} from "./ownership";
export type ExportRow={record_key:string;title:string;release_year:number;kind:string;format:string;edition:string|null;quantity:number;acquired_on:string|null;distributor:string|null;barcode:string|null;location:string|null;notes:string|null};
export async function exportRows(s:Awaited<ReturnType<typeof createClient>>,uid:string){
 const rows:ExportRow[]=[];
 for(let offset=0;offset<100000;offset+=500){
  const r=await s.from("omh_collection_export").select("record_key,title,release_year,kind,format,edition,quantity,acquired_on,distributor,barcode,location,notes").eq("user_id",uid).order("title").order("release_year").order("record_key").range(offset,offset+499);
  if(r.error)throw Error("Collection unavailable");rows.push(...((r.data??[]) as ExportRow[]));if((r.data??[]).length<500)return rows;
 }
 throw Error("Collection exceeds download limit");
}
export const columns=["title","year","format","quantity","edition","acquired_on","distributor","barcode","location","notes"] as const;
export function csvCell(v:unknown){let text=String(v??"");if(/^[\s\u0000-\u001f]*[=+\-@]/.test(text)||/^[\t\r\n]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';}
export function csv(rows:unknown[][]){return "\uFEFF"+rows.map(r=>r.map(csvCell).join(",")).join("\r\n")+"\r\n";}
export function detailRows(rows:ExportRow[]):unknown[][]{return [Array.from(columns),...rows.map(r=>[r.title,r.release_year,r.format,r.quantity,r.edition,r.acquired_on,r.distributor,r.barcode,r.location,r.notes])];}
export function summaryRows(rows:ExportRow[]):unknown[][]{
 const map=new Map<string,{title:string;year:number;kind:string;formats:Map<string,number>}>();
 for(const r of rows){const key=JSON.stringify([r.title,r.release_year,r.kind]);let group=map.get(key);if(!group){group={title:r.title,year:r.release_year,kind:r.kind,formats:new Map()};map.set(key,group);}group.formats.set(r.format,(group.formats.get(r.format)??0)+r.quantity);}
 return [["Title","Year","Catalog status",...ownershipFormats,"Total copies"],...[...map.values()].map(g=>[g.title,g.year,g.kind,...ownershipFormats.map(f=>g.formats.get(f)??0),[...g.formats.values()].reduce((a,b)=>a+b,0)])];
}
