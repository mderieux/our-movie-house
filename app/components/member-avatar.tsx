"use client";
import {useState} from "react";
import {validProfileAvatar} from "../lib/profile-avatar";
export default function MemberAvatar({src,name}:{src?:string|null;name?:string|null}){
 const [failed,setFailed]=useState<string|null>(null);
 return src&&failed!==src&&validProfileAvatar(src)?<img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(src)}/>:<span>{Array.from((name||"Member").trim())[0]?.toUpperCase()||"M"}</span>;
}
