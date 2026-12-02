"use client";
import {useState,useTransition} from "react";
import {setWatchlistMembership} from "../watchlist/actions";

export default function WatchlistToggle({movieId,saved}:{movieId:string;saved:boolean}){
 const [pending,startTransition]=useTransition();
 const [message,setMessage]=useState("");
 const [failed,setFailed]=useState(false);
 const [confirmed,setConfirmed]=useState<boolean|null>(null);
 const current=confirmed??saved;
 function toggle(){
   setMessage("");setFailed(false);
   startTransition(async()=>{
     try{
       const result=await setWatchlistMembership(movieId,!current);
       if(result.ok)setConfirmed(!current);
       setFailed(!result.ok);setMessage(result.message);
     }catch{setFailed(true);setMessage("Unable to confirm your watchlist update. Refresh or try again.");}
   });
 }
 return <div><button type="button" onClick={toggle} disabled={pending} aria-busy={pending} className={current?"button-secondary":"button-primary"}>{pending?(current?"Removing…":"Adding…"):current?"✓ Saved to My Watchlist — Remove":"＋ Add to My Watchlist"}</button><p role={failed?"alert":"status"}>{message}</p></div>;
}
