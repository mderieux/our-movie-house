"use client";
import {useState} from "react";
export default function PrintDiscussionGuide({title,before,after,biblical}:{title:string;before:string[];after:string[];biblical?:{scripture:string[];before:string[];after:string[]}}){
 const [blocked,setBlocked]=useState(false);
 function printGuide(){
  const w=window.open("","_blank","width=800,height=900");if(!w){setBlocked(true);return;}setBlocked(false);w.opener=null;
  const d=w.document;d.title="Beyond the Screen — "+title;
  const style=d.createElement("style");style.textContent="body{font-family:Georgia,serif;color:#252321;margin:32px;line-height:1.55}h1,h2{color:#792f3b}li{margin-bottom:10px}h2{break-after:avoid}li{break-inside:avoid}@page{margin:15mm}";d.head.append(style);
  function add(tag:string,text:string,parent:HTMLElement=d.body){const el=d.createElement(tag);el.textContent=text;parent.append(el);return el;}
  add("p","OUR MOVIE HOUSE");add("h1","Beyond the Screen");add("h2",title);
  for(const [label,questions] of [["Before the movie",before],["After the movie — contains spoilers",after]] as const){add("h2",label);const ol=d.createElement("ol");d.body.append(ol);for(const q of questions)add("li",q,ol);}
  if(biblical){add("h1","A Biblical Perspective");for(const [label,questions] of [["Scripture connections",biblical.scripture],["Before the movie — faith reflection",biblical.before],["After the movie — contains spoilers",biblical.after]] as const){add("h2",label);const ol=d.createElement("ol");d.body.append(ol);for(const q of questions)add("li",q,ol);}}
  w.focus();w.print();
 }
 return <><button type="button" onClick={printGuide} className="button-secondary">Print discussion guide</button>{blocked&&<p role="status">Please allow pop-ups to print the guide.</p>}</>;
}
