"use client";
import { useEffect, useState } from "react";
export function EventTimeInput() {
  const [iso,setIso] = useState("");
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
