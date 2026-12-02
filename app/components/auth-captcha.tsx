"use client";
import Script from "next/script";
import {useEffect,useRef,useState} from "react";

type Turnstile = {render:(element:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void;reset:(id:string)=>void};
function api(){return (window as Window&{turnstile?:Turnstile}).turnstile;}

// Each form receives its own single-use token. Supabase verifies it server-side.
export default function AuthCaptcha({siteKey}:{siteKey:string}){
 const host=useRef<HTMLDivElement>(null),widget=useRef<string|null>(null);
 const [ready,setReady]=useState(false),[token,setToken]=useState(""),[failed,setFailed]=useState(false);
 useEffect(()=>{
  if(!siteKey||!ready||!host.current)return;
  const turnstile=api();
  if(!turnstile){setFailed(true);return;}
  try{
   widget.current=turnstile.render(host.current,{
    sitekey:siteKey,appearance:"interaction-only",size:"flexible",theme:"auto",
    "response-field":false,
    callback:(value:string)=>{setToken(value);setFailed(false);},
    "expired-callback":()=>setToken(""),
    "timeout-callback":()=>{setToken("");setFailed(true);},
    "error-callback":()=>{setToken("");setFailed(true);}
   });
  }catch{setFailed(true);}
  return()=>{if(widget.current!==null){turnstile.remove(widget.current);widget.current=null;}};
 },[ready,siteKey]);
 if(!siteKey)return null;
 function retry(){
  setToken("");setFailed(false);
  if(widget.current!==null&&api())api()?.reset(widget.current);
  else window.location.reload();
 }
 return <div style={{minWidth:0,maxWidth:"100%"}}>
  <Script id="omh-turnstile" src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={()=>setReady(true)} onError={()=>setFailed(true)}/>
  <div ref={host}/>
  <input type="hidden" name="captchaToken" value={token}/>
  <small role="status">{failed?"Human verification unavailable. Please retry.":token?"Human verification complete.":"Human verification is required before submitting."}</small>
  {failed&&<button type="button" className="button-secondary" onClick={retry}>Retry verification</button>}
  <noscript>Enable JavaScript to complete human verification.</noscript>
 </div>;
}
