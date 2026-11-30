"use client";
import {useState} from "react";
export default function BrandLogo({variant="wordmark"}:{variant?:"wordmark"|"icon"}){
 const [failed,setFailed]=useState(false);
 if(failed)return variant==="icon"?<span className="omh-brand-icon-fallback" aria-hidden="true">OMH</span>:<span className="logo omh-wordmark">OUR <span>MOVIE</span> HOUSE<small>THE ART OF CINEMA</small></span>;
 return variant==="icon"?<img className="omh-brand-icon" src="/brand/omh-icon-192.png" alt="" width={192} height={192} onError={()=>setFailed(true)}/>:<img className="omh-brand-wordmark" src="/brand/omh-header.webp" alt="Our Movie House" width={720} height={240} fetchPriority="high" onError={()=>setFailed(true)}/>;
}
