"use client";
import {useRef} from "react";
import type {ReactNode} from "react";
export default function NavDropdown({label,children}:{label:string;children:ReactNode}){
 const ref=useRef<HTMLDetailsElement>(null);
 const close=()=>{if(ref.current)ref.current.open=false;};
 return <details ref={ref} onMouseLeave={close} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))close();}} onKeyDown={e=>{if(e.key==="Escape"){close();ref.current?.querySelector("summary")?.focus();}}} onClick={e=>{if(e.target instanceof Element&&e.target.closest("a"))close();}}><summary>{label}</summary><div>{children}</div></details>;
}
