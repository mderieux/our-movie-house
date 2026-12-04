import Link from "next/link";
export default function CalendarOptions({id,title,startsAt,runtime}:{id:string;title:string;startsAt:string;runtime:number|null}){
 const start=new Date(startsAt);
 if(!Number.isFinite(start.getTime()))return null;
 const minutes=runtime&&runtime>0&&runtime<=600?runtime:120;
 const end=new Date(start.getTime()+minutes*60000);
 const stamp=(d:Date)=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
 const detail="View current event details in Our Movie House: https://ourmoviehouse.com/events#event-"+id;
 const google="https://calendar.google.com/calendar/render?"+new URLSearchParams({action:"TEMPLATE",text:title,dates:stamp(start)+"/"+stamp(end),details:detail});
 const outlook="https://outlook.live.com/calendar/0/deeplink/compose?"+new URLSearchParams({subject:title,startdt:start.toISOString(),enddt:end.toISOString(),body:detail});
 return <details className="omh-film-next-details"><summary>Add to Calendar</summary><div className="omh-link-grid"><a href={google} target="_blank" rel="noopener noreferrer">Google Calendar ↗</a><a href={outlook} target="_blank" rel="noopener noreferrer">Outlook Calendar ↗</a><Link href={"/events/calendar/"+id} prefetch={false}>Apple / other calendar (.ics) ↓</Link></div><p className="detail-muted">Estimated duration: {minutes} minutes. Calendar copies do not update automatically. Private location and notes remain on the website.</p></details>;
}
