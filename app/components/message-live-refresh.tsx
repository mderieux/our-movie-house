"use client";
import {useEffect} from "react";
import {useRouter} from "next/navigation";
import {createBrowserClient} from "@supabase/ssr";

export default function MessageLiveRefresh({userId}:{userId:string}){
 const router=useRouter();
 useEffect(()=>{
  const s=createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
  let active=true,connected=false,timer:ReturnType<typeof setTimeout>|undefined;
  let channel:ReturnType<typeof s.channel>|undefined;
  function refresh(){
   if(!active||document.visibilityState!=="visible")return;
   if(timer!==undefined)clearTimeout(timer);
   timer=setTimeout(()=>{if(active)router.refresh();},350);
  }
  async function subscribe(){
   const {data:{session}}=await s.auth.getSession();
   if(!active||session?.user.id!==userId)return;
   await s.realtime.setAuth(session.access_token);
   if(!active)return;
   channel=s.channel("omh-dm:"+userId,{config:{private:true}})
    .on("broadcast",{event:"refresh"},refresh)
    .subscribe(status=>{connected=status==="SUBSCRIBED";if(connected)refresh();});
  }
  void subscribe().catch(()=>{connected=false;});
  const fallback=setInterval(()=>{if(!connected&&window.location.pathname.startsWith("/messages"))refresh();},15000);
  document.addEventListener("visibilitychange",refresh);
  window.addEventListener("focus",refresh);
  return ()=>{active=false;if(timer!==undefined)clearTimeout(timer);clearInterval(fallback);document.removeEventListener("visibilitychange",refresh);window.removeEventListener("focus",refresh);if(channel)void s.removeChannel(channel);};
 },[router,userId]);
 return null;
}
