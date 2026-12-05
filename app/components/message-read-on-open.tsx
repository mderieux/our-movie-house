"use client";
import {useEffect,useRef} from "react";
import {useRouter} from "next/navigation";
import {createBrowserClient} from "@supabase/ssr";
export default function MessageReadOnOpen({userId,ids}:{userId:string;ids:string[]}){
 const router=useRouter(),key=ids.join(","),done=useRef("");
 useEffect(()=>{
  if(!key)return;
  let active=true,busy=false;
  async function mark(){
   if(!active||busy||document.visibilityState!=="visible"||done.current===key)return;
   busy=true;
   try{
    const s=createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
    const {error}=await s.from("omh_direct_messages").update({read_at:new Date().toISOString()}).eq("recipient_id",userId).is("read_at",null).in("id",key.split(","));
    if(!error&&active){done.current=key;router.refresh();}
   }finally{busy=false;}
  }
  const trigger=()=>{void mark().catch(()=>{});};
  trigger();document.addEventListener("visibilitychange",trigger);
  return ()=>{active=false;document.removeEventListener("visibilitychange",trigger);};
 },[key,userId,router]);
 return null;
}
