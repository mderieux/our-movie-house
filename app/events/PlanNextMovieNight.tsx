"use client";
import {useEffect,useState} from "react";

type Film={id:string;title:string;release_year:number|null};
type Cadence="weekly"|"fortnightly"|"monthly";
function nextDate(startsAt:string,cadence:Cadence){
  const base=new Date(startsAt),now=new Date();
  if(!Number.isFinite(base.getTime()))return "";
  const future=new Date(base);
  if(cadence==="monthly"){
    // Preserve the original day of the month when possible.
    const originalDay=base.getDate();
    let offset=Math.max(1,(now.getFullYear()-base.getFullYear())*12+now.getMonth()-base.getMonth());
    do{
      future.setFullYear(base.getFullYear(),base.getMonth()+offset,1);
      const last=new Date(future.getFullYear(),future.getMonth()+1,0).getDate();
      future.setDate(Math.min(originalDay,last));
      offset++;
    }while(future<=now);
  }else{
    const days=cadence==="weekly"?7:14;
    const difference=Math.floor((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-Date.UTC(base.getFullYear(),base.getMonth(),base.getDate()))/86400000);
    let offset=Math.max(1,Math.floor(difference/days));
    do{future.setTime(base.getTime());future.setDate(base.getDate()+offset*days);offset++;}while(future<=now);
  }
  const pad=(n:number)=>String(n).padStart(2,"0");
  return future.getFullYear()+"-"+pad(future.getMonth()+1)+"-"+pad(future.getDate());
}

export default function PlanNextMovieNight({groupId,startsAt,movies,currentMovieId}:{groupId:string;startsAt:string;movies:Film[];currentMovieId:string}){
  const [cadence,setCadence]=useState<Cadence>("monthly");
  const [date,setDate]=useState("");
  const [today,setToday]=useState("");
  useEffect(()=>{
    const now=new Date();
    const pad=(n:number)=>String(n).padStart(2,"0");
    setToday(now.getFullYear()+"-"+pad(now.getMonth()+1)+"-"+pad(now.getDate()));
    setDate(nextDate(startsAt,cadence));
  },[startsAt,cadence]);
  return <details className="omh-event-section omh-beyond-screen">
    <summary>Plan the next family Movie Night</summary>
    <p>Make this a family tradition. Choose the next screening date and film, or let another family member take a turn planning. Any current group member who can see this event can volunteer to host.</p>
    <form action="/events#event-plan" method="get" className="account-form">
      <input type="hidden" name="group" value={groupId}/>
      <label>Suggested schedule<select value={cadence} onChange={e=>setCadence(e.target.value as Cadence)}><option value="weekly">Every week</option><option value="fortnightly">Every two weeks</option><option value="monthly">Every month</option></select></label>
      <label>Next date (your local calendar)<input type="date" name="suggestedDate" value={date} min={today||undefined} required onChange={e=>setDate(e.target.value)}/></label>
      <label>Next film<select name="movie" defaultValue="" required><option value="" disabled>Choose a film</option>{movies.map(m=><option key={m.id} value={m.id}>{m.title}{m.release_year?" ("+m.release_year+")":""}{m.id===currentMovieId?" — current film":""}</option>)}</select></label>
      <button type="submit" className="button-secondary" disabled={!date}>Plan this Movie Night</button>
      <p className="detail-muted">This opens the normal event planner with the chosen date, film and group. You must confirm the start time and create the event yourself. No guest details, invitations, location or RSVPs are copied. No automatic recurring events or host assignments are created.</p>
    </form>
  </details>;
}
