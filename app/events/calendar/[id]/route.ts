import {createClient} from "../../../lib/supabase/server";
export const dynamic="force-dynamic";
const escapeText=(s:string)=>s.replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/;/g,"\\;").replace(/,/g,"\\,");
const stamp=(d:Date)=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return new Response("Not found",{status:404});
 const s=await createClient();
 const {data:{user}}=await s.auth.getUser();
 if(!user)return new Response("Sign in to download this event.",{status:401});
 const {data:e,error}=await s.from("movie_nights").select("id,title,starts_at,cancelled,movie:movies!movie_nights_movie_id_fkey(runtime_minutes)").eq("id",id).maybeSingle();
 if(error||!e||e.cancelled)return new Response("Event unavailable",{status:404});
 const start=new Date(e.starts_at);
 if(!Number.isFinite(start.getTime())||start.getTime()<=Date.now())return new Response("Event unavailable",{status:404});
 const movie=Array.isArray(e.movie)?e.movie[0]:e.movie;
 const runtime=movie?.runtime_minutes;
 const minutes=runtime&&runtime>0&&runtime<=600?runtime:120;
 const end=new Date(start.getTime()+minutes*60000);
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Our Movie House//Movie Nights//EN","CALSCALE:GREGORIAN","METHOD:PUBLISH","BEGIN:VEVENT","UID:"+id+"@ourmoviehouse.com","DTSTAMP:"+stamp(new Date()),"DTSTART:"+stamp(start),"DTEND:"+stamp(end),"SUMMARY:"+escapeText(e.title),"DESCRIPTION:"+escapeText("View current event details: https://ourmoviehouse.com/events#event-"+id),"END:VEVENT","END:VCALENDAR"];
 const enc=new TextEncoder();
 const fold=(line:string)=>{let result="",bytes=0;for(const ch of line){const n=enc.encode(ch).length;if(bytes+n>75){result+="\r\n ";bytes=1;}result+=ch;bytes+=n;}return result;};
 return new Response(lines.map(fold).join("\r\n")+"\r\n",{headers:{"Content-Type":"text/calendar; charset=utf-8","Content-Disposition":"attachment; filename=\"our-movie-house-event.ics\"","Cache-Control":"private, no-store"}});
}
