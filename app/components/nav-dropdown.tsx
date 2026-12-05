"use client";
import {useEffect,useRef} from "react";
import type {ReactNode} from "react";
import {usePathname} from "next/navigation";
export default function NavDropdown({label,children,className,ariaLabel}:{label:ReactNode;children:ReactNode;className?:string;ariaLabel?:string}){
 const ref=useRef<HTMLDetailsElement>(null),path=usePathname();
 const close=()=>{if(ref.current)ref.current.open=false;};
 useEffect(()=>{if(ref.current)ref.current.open=false;},[path]);
 useEffect(()=>{
  // Touch browsers may blur summary with relatedTarget=null before a link's click.
  // Dismiss on actual outside interaction instead of hiding the tapped link.
  const outside=(event:PointerEvent)=>{if(ref.current?.open&&event.target instanceof Node&&!ref.current.contains(event.target))ref.current.open=false;};
  const focusOutside=(event:FocusEvent)=>{if(ref.current?.open&&event.target instanceof Node&&!ref.current.contains(event.target))ref.current.open=false;};
  document.addEventListener("pointerdown",outside);
  document.addEventListener("focusin",focusOutside);
  return ()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("focusin",focusOutside);};
 },[]);
 return <details ref={ref} className={className} name="omh-navigation" onPointerLeave={e=>{if(e.pointerType==="mouse"&&window.matchMedia("(hover: hover) and (pointer: fine)").matches&&!e.currentTarget.querySelector(":focus-visible"))close();}} onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();close();ref.current?.querySelector("summary")?.focus();}}} onClick={e=>{if(e.target instanceof Element&&e.target.closest("a")){const current=ref.current;window.setTimeout(()=>{if(current?.isConnected)current.open=false;},0);}}}><summary aria-label={ariaLabel}>{label}</summary><div>{children}</div></details>;
}
