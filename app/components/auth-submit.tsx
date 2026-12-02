"use client";
import Script from "next/script";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {useFormStatus} from "react-dom";

type TurnstileApi={
 render:(element:HTMLElement,options:Record<string,unknown>)=>string;
 reset:(id:string)=>void;
 remove:(id:string)=>void;
};
function api(){return (window as Window & {turnstile?:TurnstileApi}).turnstile;}
const siteKey=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();

export default function AuthSubmit({children,className="button-primary"}:{children:ReactNode;className?:string}){
 const {pending}=useFormStatus();
 const container=useRef<HTMLDivElement>(null);
 const widget=useRef<string|null>(null);
 const wasPending=useRef(false);
 const [ready,setReady]=useState(false);
 const [token,setToken]=useState("");
 const [failed,setFailed]=useState(false);
 useEffect(()=>{
  if(!siteKey||!ready||!container.current)return;
  const turnstile=api();
  if(!turnstile){setFailed(true);return;}
  try{
   widget.current=turnstile.render(container.current,{
    sitekey:siteKey,appearance:"interaction-only",size:"flexible","response-field":false,
    callback:(value:string)=>{setToken(value);setFailed(false);},
    "expired-callback":()=>{setToken("");if(widget.current)turnstile.reset(widget.current);},
    "error-callback":()=>{setToken("");setFailed(true);},
    "timeout-callback":()=>{setToken("");setFailed(true);}
   });
  }catch{setFailed(true);}
  return ()=>{if(widget.current!==null){turnstile.remove(widget.current);widget.current=null;}};
 },[ready]);
 useEffect(()=>{
  if(wasPending.current&&!pending&&widget.current!==null){
   setToken("");api()?.reset(widget.current);
  }
  wasPending.current=pending;
 },[pending]);
 return <>
  {siteKey&&<>
   <Script id="omh-turnstile" src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={()=>setReady(true)} onError={()=>setFailed(true)}/>
   <div ref={container}/>
   <input type="hidden" name="captchaToken" value={token}/>
   {!token&&!failed&&<small role="status">Completing security verification…</small>}
   {failed&&<p role="alert">Security verification was unsuccessful. Refresh the page or check your browser settings.</p>}
   {failed&&widget.current!==null&&<button type="button" className="button-secondary" onClick={()=>{setToken("");setFailed(false);if(widget.current!==null)api()?.reset(widget.current);}}>Retry verification</button>}
  </>}
  <button className={className} type="submit" disabled={pending||Boolean(siteKey&&!token)} aria-busy={pending}>{pending?"Please wait…":children}</button>
 </>;
}
