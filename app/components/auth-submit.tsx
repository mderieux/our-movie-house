"use client";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {useFormStatus} from "react-dom";

type TurnstileApi={
 ready:(callback:()=>void)=>void;
 render:(element:HTMLElement,options:Record<string,unknown>)=>string;
 reset:(id:string)=>void;
 remove:(id:string)=>void;
};
function api(){return (window as Window & {turnstile?:TurnstileApi}).turnstile;}
const siteKey=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
let loading:Promise<TurnstileApi>|undefined;
function loadTurnstile():Promise<TurnstileApi>{
 const existing=api();
 if(existing&&typeof existing.render==="function")return Promise.resolve(existing);
 if(loading)return loading;
 loading=new Promise<TurnstileApi>((resolve,reject)=>{
  const script=document.createElement("script");
  script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  script.async=true;
  let settled=false;
  const timeout=window.setTimeout(()=>fail("script-timeout"),30000);
  function fail(code:string){if(settled)return;settled=true;window.clearTimeout(timeout);script.remove();reject(new Error(code));}
  script.onerror=()=>fail("script-load");
  script.onload=()=>{
   const turnstile=api();
   if(!turnstile||typeof turnstile.render!=="function"){fail("api-unavailable");return;}
   if(settled)return;settled=true;window.clearTimeout(timeout);resolve(turnstile);
  };
  document.head.appendChild(script);
 }).catch(error=>{loading=undefined;throw error;});
 return loading;
}
export default function AuthSubmit({children,className="button-primary"}:{children:ReactNode;className?:string}){
 const {pending}=useFormStatus();
 const container=useRef<HTMLDivElement>(null);
 const widget=useRef<string|null>(null);
 const wasPending=useRef(false);
 const [token,setToken]=useState("");
 const [error,setError]=useState("");
 const [attempt,setAttempt]=useState(0);
 useEffect(()=>{
  if(!siteKey)return;
  let cancelled=false;
  let turnstile:TurnstileApi|undefined;
  setToken("");setError("");
  loadTurnstile().then(instance=>{
   if(cancelled||!container.current)return;
   turnstile=instance;
   widget.current=instance.render(container.current,{
    sitekey:siteKey,size:"normal",appearance:"interaction-only","response-field":false,
    retry:"auto","retry-interval":8000,"refresh-expired":"auto","refresh-timeout":"auto",
    callback:(value:string)=>{if(!cancelled){setToken(value);setError("");}},
    "expired-callback":()=>{if(!cancelled)setToken("");},
    "error-callback":(code:string)=>{if(!cancelled){setToken("");setError(String(code||"widget-error"));}},
    "timeout-callback":()=>{if(!cancelled){setToken("");setError("challenge-timeout");}}
   });
  }).catch(err=>{if(!cancelled)setError(err instanceof Error&&/^(script-timeout|script-load|api-unavailable)$/.test(err.message)?err.message:"widget-initialization");});
  return ()=>{cancelled=true;if(widget.current!==null){try{turnstile?.remove(widget.current);}catch{}widget.current=null;}};
 },[attempt]);
 useEffect(()=>{
  if(wasPending.current&&!pending&&widget.current!==null){
   setToken("");api()?.reset(widget.current);
  }
  wasPending.current=pending;
 },[pending]);
 return <>
  {siteKey&&<>
   <div ref={container} style={{maxWidth:"100%",minHeight:0}}/>
   <input type="hidden" name="captchaToken" value={token}/>
   {!token&&!error&&<small role="status">Completing security verification…</small>}
   {error&&<><p role="alert">Security verification unsuccessful (code: {error}). Try again or check browser settings.</p><button type="button" className="button-secondary" disabled={pending} onClick={()=>{setToken("");setError("");setAttempt(n=>n+1);}}>Retry verification</button></>}
  </>}
  <button className={className} type="submit" disabled={pending||Boolean(siteKey&&!token)} aria-busy={pending}>{pending?"Please wait…":children}</button>
 </>;
}
