import {resolveGuest} from "../../../../lib/external-guest";
export const dynamic="force-dynamic";
const escapeText=(s:string)=>s.replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/;/g,"\\;").replace(/,/g,"\\,");
const stamp=(d:Date)=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
export async function GET(_request:Request,{params}:{params:Promise<{token:string}>}){
 const {token}=await params;
 const r=await resolveGuest(token);
 if(!r||r.event.cancelled)return new Response("Event unavailable",{status:404,headers:{"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"}});
 const e=r.event,id=e.id;
 const {data:movie,error}=await r.s.from("movies").select("runtime_minutes").eq("id",e.movie_id).maybeSingle();
 if(error)return new Response("Event unavailable",{status:503});
 const start=new Date(e.starts_at);
 if(!Number.isFinite(start.getTime())||start.getTime()<=Date.now())return new Response("Event unavailable",{status:404});
 const runtime=movie?.runtime_minutes;
 const minutes=runtime&&runtime>0&&runtime<=600?runtime:120;
 const end=new Date(start.getTime()+minutes*60000);
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Our Movie House//Movie Nights//EN","CALSCALE:GREGORIAN","METHOD:PUBLISH","BEGIN:VEVENT","UID:"+id+"@ourmoviehouse.com","DTSTAMP:"+stamp(new Date()),"DTSTART:"+stamp(start),"DTEND:"+stamp(end),"SUMMARY:"+escapeText(e.title),"DESCRIPTION:"+escapeText("Contact your host or open your original private invitation for current event details."),"END:VEVENT","END:VCALENDAR"];
 const enc=new TextEncoder();
 const fold=(line:string)=>{let result="",bytes=0;for(const ch of line){const n=enc.encode(ch).length;if(bytes+n>75){result+="\r\n ";bytes=1;}result+=ch;bytes+=n;}return result;};
 return new Response(lines.map(fold).join("\r\n")+"\r\n",{headers:{"Content-Type":"text/calendar; charset=utf-8","Content-Disposition":"attachment; filename=\"our-movie-house-event.ics\"","Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow"}});
}
