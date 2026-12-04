"use client";
import { useEffect, useState } from "react";
export function EventTimeInput({suggestedDate=""}:{suggestedDate?:string}={}) {
  const [iso,setIso] = useState("");
  const [date,setDate]=useState(suggestedDate);
  const [time,setTime]=useState("");
  function update(d:string,t:string){const local=d&&t?new Date(d+"T"+t):null;setIso(local&&Number.isFinite(local.getTime())?local.toISOString():"");}
  if(suggestedDate)return <><label htmlFor="localDate">Date (family suggestion; change if needed)</label><input id="localDate" type="date" value={date} required onChange={e=>{setDate(e.target.value);update(e.target.value,time);}}/><label htmlFor="localTime">Start time (your local time)</label><input id="localTime" type="time" value={time} required onChange={e=>{setTime(e.target.value);update(date,e.target.value);}}/><input type="hidden" name="startsAt" value={iso}/></>;
  return <>
    <label htmlFor="localStarts">Date and time (your local time)</label>
    <input id="localStarts" type="datetime-local" required onChange={e => { const date = new Date(e.target.value); setIso(Number.isFinite(date.getTime()) ? date.toISOString() : ""); }} />
    <input type="hidden" name="startsAt" value={iso} />
  </>;
}
export function EventTime({ value }: { value: string }) {
  const [mounted,setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return <time dateTime={value}>{mounted ? new Date(value).toLocaleString(undefined,{dateStyle:"full",timeStyle:"short"}) : new Date(value).toISOString().replace("T"," ").slice(0,16)+" UTC"}</time>;
}

export function EditEventTimeInput({value,id}:{value:string;id:string}){
 const [iso,setIso]=useState(value);
 const [local,setLocal]=useState("");
 useEffect(()=>{
 const date=new Date(value);
 if(!Number.isFinite(date.getTime()))return;
 const pad=(n:number)=>String(n).padStart(2,"0");
 setLocal(date.getFullYear()+"-"+pad(date.getMonth()+1)+"-"+pad(date.getDate())+"T"+pad(date.getHours())+":"+pad(date.getMinutes()));
 setIso(value);
 },[value]);
 return <><label htmlFor={id}>Date and time (your local time)</label><input id={id} type="datetime-local" value={local} required onChange={e=>{setLocal(e.target.value);const date=new Date(e.target.value);setIso(Number.isFinite(date.getTime())?date.toISOString():"");}}/><input type="hidden" name="startsAt" value={iso}/></>;
}
