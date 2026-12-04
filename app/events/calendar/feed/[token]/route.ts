import {createHash} from "node:crypto";
import {guestAdmin} from "../../../../lib/external-guest";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow"};
const esc=(s:string)=>s.replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/;/g,"\\;").replace(/,/g,"\\,");
const stamp=(d:Date)=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
const enc=new TextEncoder();
function fold(line:string){let out="",bytes=0;for(const ch of line){const n=enc.encode(ch).length;if(bytes+n>75){out+="\r\n ";bytes=1;}out+=ch;bytes+=n;}return out;}
type Entry={id:string;title:string;starts_at:string;cancelled:boolean;runtime:number|null;sequence:number;modified_at:string};
export async function GET(_request:Request,{params}:{params:Promise<{token:string}>}){
 const {token}=await params;if(!/^[a-f0-9]{64}$/.test(token))return new Response("Not found",{status:404,headers});
 const s=guestAdmin();if(!s)return new Response("Calendar unavailable",{status:503,headers});
 const {data,error}=await s.rpc("omh_calendar_feed",{p_hash:createHash("sha256").update(token).digest("hex")});
 if(error)return new Response("Calendar unavailable",{status:503,headers});
 if(!Array.isArray(data))return new Response("Not found",{status:404,headers});
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Our Movie House//Movie Nights//EN","CALSCALE:GREGORIAN","METHOD:PUBLISH","X-WR-CALNAME:Our Movie House Movie Nights"];
 for(const e of data as Entry[]){
 const start=new Date(e.starts_at),modified=new Date(e.modified_at);if(!Number.isFinite(start.getTime())||!Number.isFinite(modified.getTime()))continue;
 const end=new Date(start.getTime()+(e.runtime&&e.runtime>0&&e.runtime<=600?e.runtime:120)*60000);
 lines.push("BEGIN:VEVENT","UID:"+e.id+"@ourmoviehouse.com","DTSTAMP:"+stamp(modified),"LAST-MODIFIED:"+stamp(modified),"SEQUENCE:"+e.sequence,"DTSTART:"+stamp(start),"DTEND:"+stamp(end),"SUMMARY:"+esc(e.title),"STATUS:"+(e.cancelled?"CANCELLED":"CONFIRMED"),"CLASS:PRIVATE","DESCRIPTION:"+esc("Sign in to Our Movie House for current details and RSVP."),"END:VEVENT");
 }
 lines.push("END:VCALENDAR");
 return new Response(lines.map(fold).join("\r\n")+"\r\n",{headers:{...headers,"Content-Type":"text/calendar; charset=utf-8","Content-Disposition":"inline; filename=\"our-movie-house.ics\""}});
}
