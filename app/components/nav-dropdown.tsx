"use client";
import {useEffect,useRef} from "react";
import type {ReactNode} from "react";
export default function NavDropdown({label,children,className,ariaLabel}:{label:ReactNode;children:ReactNode;className?:string;ariaLabel?:string}){
 const ref=useRef<HTMLDetailsElement>(null);
 const close=()=>{if(ref.current)ref.current.open=false;};
 useEffect(()=>{
  const outside=(event:PointerEvent)=>{if(ref.current?.open&&event.target instanceof Node&&!ref.current.contains(event.target))ref.current.open=false;};
  document.addEventListener("pointerdown",outside);
  return ()=>document.removeEventListener("pointerdown",outside);
 },[]);
 return <details ref={ref} className={className} name="omh-navigation" onPointerLeave={e=>{if(e.pointerType==="mouse"&&!e.currentTarget.querySelector(":focus-visible"))close();}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))close();}} onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();close();ref.current?.querySelector("summary")?.focus();}}} onClick={e=>{if(e.target instanceof Element&&e.target.closest("a"))close();}}><summary aria-label={ariaLabel}>{label}</summary><div>{children}</div></details>;
}
