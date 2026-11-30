import assert from "node:assert/strict";
import {mkdtemp, mkdir, copyFile, writeFile, symlink, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,dirname,resolve} from "node:path";
import {createRequire} from "node:module";
import {spawn} from "node:child_process";
const root=process.cwd();
const require=createRequire(join(resolve(process.argv[2]),"package.json"));
const {chromium,webkit}=require("playwright");
const dir=await mkdtemp(join(tmpdir(),"omh-carousel-"));
const port=43127,base="http://127.0.0.1:"+port;
let server;
const put=async(path,content)=>{await mkdir(dirname(join(dir,path)),{recursive:true});await writeFile(join(dir,path),content)};
const copy=async(path)=>{await mkdir(dirname(join(dir,path)),{recursive:true});await copyFile(join(root,path),join(dir,path));};
async function until(fn,label){for(let i=0;i<100;i++){if(await fn())return;await new Promise(r=>setTimeout(r,100));}throw Error("Timed out: "+label);}
try{
 await symlink(join(root,"node_modules"),join(dir,"node_modules"),"dir");
 await put("package.json",JSON.stringify({name:"omh-carousel-fixture",private:true,dependencies:{next:"*",react:"*","react-dom":"*"}}));
 for(const path of ["app/my-movie-house/collection/collection-views.tsx","app/components/catalog-image.tsx","app/globals.css","app/collection-views.css"])await copy(path);
 await put("app/layout.tsx",'import "./globals.css";import "./collection-views.css";export default function Layout({children}:{children:React.ReactNode}){return <html><body><main style={{width:"min(94%,608px)",margin:"auto"}}>{children}</main></body></html>}');
 await put("app/page.tsx",`import CollectionViews from "./my-movie-house/collection/collection-views";
 export default async function Page({searchParams}:{searchParams:Promise<{mode?:string;count?:string;detail?:string}>}){
 const p=await searchParams;const mode=p.mode==="check"?"check":"owned";const count=Math.min(30,Math.max(0,Number(p.count??"3")));
 const items=Array.from({length:count},(_,i)=>({id:String(i),title:"Movie "+(i+1),year:1940+i,formats:["DVD","Blu-ray"],copies:2,poster:null,rating:8.125,detailHref:"/?detail=1",manageHref:"/?detail=1"}));
 return <CollectionViews key={mode+count+p.detail} mode={mode} detail={p.detail==="1"} items={items}><div data-testid="list-content">Existing ownership list or editor</div></CollectionViews>;}
 `);
 server=spawn(process.execPath,[join(root,"node_modules/next/dist/bin/next"),"dev","--webpack","--hostname","127.0.0.1","--port",String(port)],{cwd:dir,env:{...process.env,NEXT_TELEMETRY_DISABLED:"1"},stdio:"inherit"});
 await until(async()=>{try{return (await fetch(base)).ok}catch{return false}},"fixture server");
 for(const [name,engine] of [["chromium",chromium],["webkit",webkit]]){
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:"reduce"});
   await context.addInitScript(()=>{window.__ticks=0;window.__vibrations=0;try{Object.defineProperty(navigator,"vibrate",{configurable:true,value:()=>{window.__vibrations++;return true}})}catch{};if(window.AudioContext){const original=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(){const o=original.call(this);const start=o.start.bind(o);o.start=(...args)=>{window.__ticks++;return start(...args)};return o;};}});
   const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(String(e)));
   await page.goto(base);
   const carousel=page.getByRole("button",{name:"Carousel",exact:true});
   const grid=page.getByRole("button",{name:"Poster grid",exact:true});
   const list=page.getByRole("button",{name:"Quick list",exact:true});
   const track=page.getByRole("region",{name:"Swipeable movie posters"});
   const prev=page.getByRole("button",{name:"Previous poster"}),next=page.getByRole("button",{name:"Next poster"});
   const selected=async(n)=>until(async()=>await page.locator(".omh-cover-slide[data-position=center] a").getAttribute("aria-label")==="Open Movie "+n,"selected "+n);
   await page.getByLabel("Click sound",{exact:true}).waitFor();await selected(1);assert.equal(await carousel.getAttribute("aria-pressed"),"true");assert.equal(await prev.isDisabled(),true);
   await next.click();await selected(2);assert.equal(await page.locator(".omh-cover-info h3").innerText(),"Movie 2 (1941)");
   assert.match(await page.locator(".omh-cover-info").innerText(),/8\.125/);
   assert.equal(await page.evaluate(()=>window.__ticks),0);assert.equal(await page.evaluate(()=>window.__vibrations),0);
   await carousel.click();await selected(2); // reselecting current mode must not reset poster
   await track.focus();await page.keyboard.press("End");await selected(3);assert.equal(await next.isDisabled(),true);
   await track.focus();await page.keyboard.press("Home");await selected(1);
   await track.focus();await page.keyboard.press("ArrowRight");await selected(2);
   assert.equal(await page.locator(".omh-cover-slide a[tabindex='0']").count(),1);
   await grid.click();await page.locator(".omh-collection-poster-grid").waitFor();assert.equal(await page.locator(".omh-collection-poster-grid article").count(),3);
   await page.reload();await page.locator(".omh-collection-poster-grid").waitFor();assert.equal(await grid.getAttribute("aria-pressed"),"true");
   await list.click();await page.getByTestId("list-content").waitFor();await page.reload();await page.getByTestId("list-content").waitFor();assert.equal(await list.getAttribute("aria-pressed"),"true");
   await page.goto(base+"/?mode=check");await page.getByTestId("list-content").waitFor();assert.equal(await list.getAttribute("aria-pressed"),"true");
   await page.goto(base);await page.getByTestId("list-content").waitFor();await carousel.click();await selected(1);await page.getByLabel("Click sound",{exact:true}).waitFor();
   const vib=page.getByLabel("Vibration",{exact:true});
   await vib.waitFor();await vib.check();await next.click();await selected(2);await until(async()=>await page.evaluate(()=>window.__vibrations)>0,"simulated vibration");await vib.uncheck();
   const sound=page.getByLabel("Click sound",{exact:true});
   {await sound.waitFor();await sound.check();await page.waitForTimeout(250);await prev.click();await selected(1);await until(async()=>await page.evaluate(()=>window.__ticks)>0,"synthesized sound");await page.reload();await selected(1);await until(async()=>await sound.isChecked(),"sound preference");await sound.uncheck();}
   await page.goto(base+"/?count=1");await selected(1);assert.equal(await prev.isDisabled(),true);assert.equal(await next.isDisabled(),true);
   await page.goto(base+"/?count=0");await page.getByTestId("list-content").waitFor();assert.equal(await carousel.count(),0);
   await page.goto(base+"/?detail=1");await page.getByTestId("list-content").waitFor();assert.equal(await carousel.count(),0);
   await page.goto(base+"/?count=30");await selected(1);await track.focus();await page.keyboard.press("End");await selected(30);assert.equal(await next.isDisabled(),true);
   for(const width of [320,360,390,430,768,1280]){await page.setViewportSize({width,height:844});await page.waitForTimeout(100);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"document overflow "+width);}
   assert.deepEqual(errors,[]);console.log(name+": component navigation, view persistence, empty/detail/large collections, feedback controls and responsive checks passed");
  }finally{await browser.close();}
 }
}finally{if(server){server.kill();await new Promise(r=>setTimeout(r,500));}await rm(dir,{recursive:true,force:true});}
