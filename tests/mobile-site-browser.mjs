import assert from "node:assert/strict";
import {createServer} from "node:http";
import {spawn} from "node:child_process";
import {createRequire} from "node:module";
import {resolve,join} from "node:path";
const require=createRequire(join(resolve(process.argv[2]),"package.json"));
const {chromium,webkit}=require("playwright");
const api="http://127.0.0.1:43128",base="http://127.0.0.1:43129";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,api,"Only loopback synthetic data is allowed");
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,"build-only-placeholder");
const id=n=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const films=Array.from({length:45},(_,i)=>({id:id(i+1),movie_id:"FIXTURE-"+i,title:i===0?"A Sample Film With a Longer Title":("Fixture Film "+(i+1)),release_year:1932+(i%9)*4,genre_1:i===0?"Western":"Drama",genre_2:"Adventure",imdb_rating:8.2,runtime_minutes:100,poster_url:null,production_studio:"Fixture studio",synopsis:"Synthetic movie record for mobile browser tests only.",created_at:"2025-01-01T00:00:00Z"}));
const person={id:id(31),person_id:"FIXTURE-PERSON",name:"Sample Film Contributor",birth_year:1900,death_year:1975,biography:"Synthetic film contributor.",photo_url:null};
const collection={id:id(41),name:"Sample Seasonal Collection",description:"Synthetic curated film collection.",season:"Winter",published:true};
const list={id:id(42),name:"Sample Community List",description:"Synthetic public list.",visibility:"public"};
const ballot={id:id(43),month:"2025-01-01",phase:"nominations"};
const poll={id:id(44),question:"Which sample genre do you prefer?",closed:false,created_at:"2025-01-01"};
const rows={
 movies:films,people:[person,{...person,id:id(101),person_id:"FIXTURE-PERSON-B",name:"Aaron Zebra"},{...person,id:id(102),person_id:"FIXTURE-PERSON-C",name:"Zoe Able"}],omh_community_rating_summary:films.map(m=>({movie_id:m.id,average:8.125,rating_count:3})),
 movie_cast:films.slice(0,3).map((m,i)=>({id:id(60+i),movie_id:m.movie_id,person_id:person.person_id,credit_type:"Actor",role_importance:"Lead",character_name:"Sample character",people:person,person,movie:m})),
 omh_editorial_collections:[collection],omh_editorial_collection_items:films.map(m=>({collection_id:collection.id,movie_id:m.id,movie:m})),
 omh_movie_lists:[list],omh_movie_list_items:films.map(m=>({list_id:list.id,movie_id:m.id,movie:m})),
 omh_monthly_ballots:[ballot],omh_monthly_candidates:[{ballot_id:ballot.id,movie_id:films[0].id,movie:films[0]}],
 omh_polls:[poll],omh_poll_options:[{id:id(45),poll_id:poll.id,label:"Drama"},{id:id(46),poll_id:poll.id,label:"Comedy"}],
 movie_awards:[{id:id(47),movie_id:films[0].id,category:"Best Picture",result:"Won",recipient:"Sample recipient",event:{organization:"AMPAS",event_name:"Sample ceremony",event_year:1933}}]
};
let requestCount=0;
const mock=createServer((req,res)=>{
 const url=new URL(req.url,api);
 const reply=(status,data)=>{res.writeHead(status,{"Content-Type":"application/json"});res.end(JSON.stringify(data))};
 if(url.pathname.startsWith("/auth/v1/"))return reply(401,{code:"session_not_found",message:"Guest fixture only"});
 if(!url.pathname.startsWith("/rest/v1/")||!["GET","HEAD"].includes(req.method))return reply(405,{message:"Fixture is read-only"});
 requestCount++;
 const table=url.pathname.split("/").at(-1);let result=[...(rows[table]??[])];
 for(const [key,value] of url.searchParams)if(value.startsWith("eq."))result=result.filter(r=>String(r[key])===value.slice(3));
 const count=result.length;res.setHeader("Content-Range",count?"0-"+(count-1)+"/"+count:"*/0");
 if(req.method==="HEAD"){res.writeHead(200);return res.end();}
 // GET maybeSingle normally receives an array; explicit single uses the object media type.
 if((req.headers.accept??"").includes("application/vnd.pgrst.object+json"))return reply(result.length===1?200:406,result.length===1?result[0]:{code:"PGRST116",message:"Fixture has no single row"});
 return reply(200,result);
});
await new Promise((ok,fail)=>{mock.once("error",fail);mock.listen(43128,"127.0.0.1",ok)});
const app=spawn(process.execPath,[join(process.cwd(),"node_modules/next/dist/bin/next"),"start","--hostname","127.0.0.1","--port","43129"],{env:process.env,stdio:"inherit"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function ready(){for(let i=0;i<100;i++){try{if((await fetch(base)).ok)return}catch{}await sleep(200);}throw Error("Compiled app did not start");}
const routes=["/","/movies","/login","/forgot-password","/about","/guide","/install","/education","/people","/people/"+person.id,"/timeline","/awards","/rankings","/rankings/people","/collections","/collections/"+collection.id,"/compare?a="+films[0].id+"&b="+films[1].id,"/random","/community","/lists","/lists/"+list.id,"/movie-of-the-month","/polls","/trivia","/trivia/awards","/image-credits","/movies/"+films[0].id];
const protectedRoutes=["/my-movie-house","/my-movie-house/collection","/watchlist","/friends","/families","/events","/notifications","/classrooms","/profile","/start","/admin/releases","/families/"+id(99)+"/library"];
const failures=[];
try{
 await ready();
 for(const [name,engine] of [["chromium",chromium],["webkit",webkit]]){
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:"reduce"});
   // Leave loopback fetches native: only intercept external requests.
   await context.route(url=>url.origin!==base&&url.origin!==api&&url.protocol!=="data:",route=>route.abort());
   const page=await context.newPage();page.setDefaultTimeout(10000);const errors=[],cancelledPrefetches=new Set();page.on("pageerror",err=>errors.push(String(err)));page.on("requestfailed",req=>{const url=new URL(req.url()),reason=req.failure()?.errorText??"",headers=req.headers();if(url.origin===base){const prefetch=headers["next-router-prefetch"]==="1"||headers["purpose"]==="prefetch"||headers["sec-purpose"]==="prefetch";if(prefetch&&/cancelled|aborted/i.test(reason)&&url.searchParams.has("_rsc"))cancelledPrefetches.add(url.href);console.log(name+" loopback request failed: "+url.pathname+" "+reason+" prefetch="+prefetch);}});
   const tabs=page.getByRole("navigation",{name:"Mobile main navigation",exact:true}),view=page.getByLabel("Switch website view"),more=tabs.getByRole("button",{name:"More",exact:true}),menu=page.getByRole("navigation",{name:"More navigation",exact:true});
   async function open(path){const r=await page.goto(base+path,{waitUntil:"domcontentloaded"});assert.ok(r?.ok(),"HTTP "+r?.status()+" "+path);await page.waitForFunction(()=>document.documentElement.dataset.omhView!==undefined);await page.waitForLoadState("networkidle");}
   async function layout(label,width){
    await page.setViewportSize({width,height:844});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await page.waitForTimeout(120);
    const v=await page.evaluate(()=>{
     const doc=document.documentElement,body=document.body;
     const headings=[...document.querySelectorAll("main h1")].filter(el=>el.getClientRects().length).length;
     const result={viewport:innerWidth,document:doc.scrollWidth,body:body.scrollWidth,headings};
     if(Math.max(result.document,result.body)<=innerWidth+2)return result;
     const clipped=el=>{for(let p=el;p&&p!==body;p=p.parentElement){if(["hidden","clip","auto","scroll"].includes(getComputedStyle(p).overflowX))return true}return false;};
     const items=[...body.querySelectorAll("*")].filter(el=>el.getClientRects().length&&!clipped(el));
     result.offenders=items.filter(el=>{const r=el.getBoundingClientRect();return r.right>innerWidth+2||el.scrollWidth>el.clientWidth+3}).slice(0,16).map(el=>({tag:el.tagName,className:String(el.className).slice(0,100),right:Math.round(el.getBoundingClientRect().right),client:el.clientWidth,scroll:el.scrollWidth}));
     const walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);const text=[];
     while(walker.nextNode()&&text.length<10){const n=walker.currentNode,p=n.parentElement;if(!p||clipped(p)||!n.textContent.trim())continue;const r=document.createRange();r.selectNodeContents(n);if([...r.getClientRects()].some(x=>x.right>innerWidth+2))text.push({parent:p.tagName,cls:String(p.className).slice(0,80),text:n.textContent.trim().slice(0,60)});}
     result.text=text;
     // Diagnose by temporarily hiding one candidate region at a time. Restore before returning.
     const candidates=[...body.querySelectorAll("header,footer,main,main > section,main > .container > *,main > .container > .omh-catalog-filter-panel > *")];
     result.isolation=[];
     for(const el of candidates){const old=el.style.getPropertyValue("display"),priority=el.style.getPropertyPriority("display");el.style.setProperty("display","none","important");const w=Math.max(doc.scrollWidth,body.scrollWidth);if(w<Math.max(result.document,result.body))result.isolation.push({tag:el.tagName,cls:String(el.className).slice(0,100),width:w});if(old)el.style.setProperty("display",old,priority);else el.style.removeProperty("display");}
     return result;
    });
    assert.ok(v.headings>0,label+" missing visible main heading");assert.ok(Math.max(v.document,v.body)<=v.viewport+2,label+" overflow "+JSON.stringify(v));
   }
   for(const path of routes){
    try{await page.setViewportSize({width:320,height:844});await open(path);assert.ok(await tabs.isVisible(),"mobile tabs not visible");await layout(path,320);await layout(path,430);await layout(path+" desktop",1280);await page.setViewportSize({width:320,height:844});if(path.startsWith("/compare?")){await page.getByLabel("First film",{exact:true}).selectOption(films[2].id);assert.equal(await page.getByLabel("First film",{exact:true}).inputValue(),films[2].id);await page.getByRole("button",{name:"Compare films",exact:true}).click();await page.waitForURL(url=>url.searchParams.get("a")===films[2].id);await page.waitForLoadState("networkidle");await layout("changed comparison selection",320);}console.log(name+" public mobile route passed: "+path);}
    catch(e){failures.push(name+" "+path+": "+e.message);}
   }
   try{
    await page.setViewportSize({width:320,height:844});await open("/trivia");
    assert.ok(await page.getByRole("radio",{name:"All genres",exact:true}).isChecked());
    await page.getByText("45 movies eligible for questions · All genres.",{exact:true}).waitFor();
    await page.getByRole("radio",{name:"Choose genres",exact:true}).check();
    await page.getByText("0 movies eligible for questions · No genres.",{exact:true}).waitFor();
    await page.getByRole("button",{name:"Start Trivia Battle",exact:true}).click();
    await page.getByText("Select at least one genre or choose All genres.",{exact:true}).waitFor();
    await page.getByRole("checkbox",{name:"Western",exact:true}).check();
    await page.getByText("1 movies eligible for questions · Western.",{exact:true}).waitFor();
    await layout("trivia genre selection",320);
    await page.getByLabel("Movie collection",{exact:true}).selectOption("custom");
    await page.getByRole("button",{name:"Select matching movies",exact:true}).click();
    await page.getByText("1 movies eligible for questions · Western.",{exact:true}).waitFor();
    await page.getByRole("button",{name:"Remove",exact:true}).last().click();
    await page.getByLabel("Questions per team",{exact:true}).fill("1");
    await page.getByLabel("Time per question",{exact:true}).selectOption("0");
    await page.getByRole("button",{name:"Start Trivia Battle",exact:true}).click();
    await page.getByRole("heading",{name:"In what year was A Sample Film With a Longer Title released?",exact:true}).waitFor();
    await page.getByRole("button",{name:/1932/}).click();
    await page.getByRole("heading",{name:"Correct! +1 points",exact:true}).waitFor();
    await page.getByRole("button",{name:"See Results",exact:true}).click();
    await page.getByRole("heading",{name:"Game complete!",exact:true}).waitFor();
    await open("/trivia/awards");
    await page.getByRole("checkbox",{name:"Western",exact:true}).check();
    await page.getByRole("button",{name:"Apply genres",exact:true}).click();
    await page.waitForURL(url=>url.searchParams.get("genre")==="western");
    await page.getByText(/Selected genres: Western/).waitFor();
    await layout("awards genre selection",320);
    await page.getByRole("link",{name:"All genres",exact:true}).click();
    await page.waitForURL(url=>!url.searchParams.has("genre"));
    console.log(name+" trivia genre selection, empty selection, custom movie pool, scoring and awards filtering passed");
   }catch(e){failures.push(name+" trivia genre controls: "+e.message);}
   try{
    await page.setViewportSize({width:320,height:844});await open("/people");
    const directory=page.getByRole("navigation",{name:"Browse people by last name",exact:true});
    const names=page.locator(".omh-people-grid h3");
    assert.deepEqual(await names.allTextContents(),["Zoe Able","Sample Film Contributor","Aaron Zebra"]);
    await directory.getByRole("link",{name:"Z",exact:true}).click();await page.waitForURL(url=>url.searchParams.get("letter")==="Z");await page.waitForLoadState("networkidle");
    assert.deepEqual(await names.allTextContents(),["Aaron Zebra"]);await layout("surname letter filter",320);
    await directory.getByRole("link",{name:"All",exact:true}).click();await page.waitForURL(url=>!url.searchParams.has("letter"));await page.waitForLoadState("networkidle");
    assert.equal(await names.count(),3);
    await page.getByLabel("Search by name").fill("Zoe");await page.getByRole("button",{name:"Search People"}).click();await page.waitForURL(url=>url.searchParams.get("q")==="Zoe");await page.waitForLoadState("networkidle");
    assert.deepEqual(await names.allTextContents(),["Zoe Able"]);await directory.getByRole("link",{name:"A",exact:true}).click();await page.waitForURL(url=>url.searchParams.get("letter")==="A");await page.waitForLoadState("networkidle");assert.equal(new URL(page.url()).searchParams.get("q"),"Zoe");assert.deepEqual(await names.allTextContents(),["Zoe Able"]);
    console.log(name+" surname directory sorting, A–Z filter and search passed");
    await page.setViewportSize({width:390,height:844});await open("/");
    assert.equal(await page.locator('main[data-home-audience="guest"]').count(),1);
    assert.equal(await page.locator('main[data-home-audience="member"]').count(),0);
    const landing=page.locator('main[data-home-audience="guest"]');
    assert.ok(await landing.getByRole("heading",{name:/Great movies.*Timeless stories.*Shared experiences/}).isVisible());
    assert.ok(await landing.getByRole("link",{name:"Join free",exact:true}).isVisible());
    assert.equal(await landing.getByRole("link",{name:"Join free",exact:true}).getAttribute("href"),"/login?next=%2F#auth-register");
    assert.equal(await landing.locator(".omh-landing-benefit").count(),4);
    assert.equal(await landing.locator(".omh-landing-poster-card").count(),3);
    assert.equal(await landing.getByRole("heading",{name:"Community Top 10",exact:true}).count(),0);
    assert.equal(await tabs.getByRole("link",{name:"Library",exact:true}).count(),0);
    assert.equal(await tabs.getByRole("link",{name:"Watchlist",exact:true}).count(),0);
    assert.ok(await tabs.getByRole("link",{name:"About",exact:true}).isVisible());
    await tabs.getByRole("link",{name:"Catalog",exact:true}).click();await page.waitForURL("**/movies");await page.waitForLoadState("networkidle");
    assert.equal(await tabs.getByRole("link",{name:"Catalog",exact:true}).getAttribute("aria-current"),"page");
    const cards=page.locator(".movie-grid .movie-card"),pager=page.getByRole("navigation",{name:"Movie catalog pages"});
    try{await page.waitForFunction(()=>document.querySelectorAll(".movie-grid .movie-card").length===40,{},{timeout:10000});}catch(e){throw Error("Catalog after tab navigation: "+(await page.locator("main").innerText()).slice(0,1800)+"; cards="+await cards.count()+"; "+e.message)}assert.equal(await cards.count(),40);await pager.getByRole("button",{name:/Next/}).click();await page.getByText("Page 2 of 2",{exact:true}).waitFor();assert.equal(await cards.count(),5);
    await pager.getByRole("button",{name:/Previous/}).click();await page.getByText("Page 1 of 2",{exact:true}).waitFor();assert.equal(await cards.count(),40);
    await page.getByLabel("SEARCH THE COLLECTION",{exact:true}).fill("A Sample Film");await page.getByText(/Showing 1–1 of 1 matching films/).waitFor();assert.equal(await cards.count(),1);
    await cards.first().click();await page.waitForURL("**/movies/"+films[0].id);await page.waitForLoadState("networkidle");await layout("catalog search result detail",320);
    await page.setViewportSize({width:390,height:844});await open("/");
    await more.click();await menu.waitFor();assert.equal(await more.getAttribute("aria-expanded"),"true");
    await page.keyboard.press("Escape");await menu.waitFor({state:"hidden"});assert.ok(await more.evaluate(el=>document.activeElement===el),"More focus was not restored");
    await more.click();await menu.getByRole("link",{name:"Feature guide",exact:true}).click();await page.waitForURL("**/guide");await menu.waitFor({state:"hidden"});await page.waitForLoadState("networkidle");
    await open("/");
    await view.selectOption("desktop");await tabs.waitFor({state:"hidden"});await page.reload();await page.waitForFunction(()=>document.documentElement.dataset.omhView==="desktop");assert.ok(!await tabs.isVisible());
    const guestNav=page.getByRole("navigation",{name:"Main navigation",exact:true});assert.deepEqual(await guestNav.getByRole("link").allTextContents(),["Home","Movie Catalog","About","Sign in","Join free"]);await layout("explicit desktop on phone",390);
    await page.setViewportSize({width:1280,height:844});await view.selectOption("mobile");await tabs.waitFor();await layout("explicit mobile on desktop",1280);
    await view.selectOption("auto");await tabs.waitFor({state:"hidden"});await layout("automatic desktop landing",1280);assert.ok(await guestNav.getByRole("link",{name:"Join free",exact:true}).isVisible());
    await page.setViewportSize({width:390,height:844});await tabs.waitFor();
    await tabs.getByRole("link",{name:"Join free",exact:true}).click();await page.waitForURL(url=>url.pathname==="/login"&&url.hash==="#auth-register");assert.equal(new URL(page.url()).searchParams.get("next"),"/");await page.getByRole("button",{name:"Create free account",exact:true}).waitFor();
    await page.getByRole("link",{name:"Forgot your password?",exact:true}).click();await page.waitForURL("**/forgot-password");await page.waitForLoadState("networkidle");
    console.log(name+" focused guest landing, menu, keyboard, view persistence, desktop and registration passed");
   }catch(e){failures.push(name+" navigation: "+e.message);}
   for(const path of protectedRoutes){try{await open(path);assert.equal(new URL(page.url()).pathname,"/login","guest access did not redirect");}catch(e){failures.push(name+" guest "+path+": "+e.message);}}
   const unexpected=errors.filter(error=>{if(name!=="webkit")return true;const m=error.match(/^Fetch API cannot load (http:\s*\/{1,2}[^ ]+) due to access control checks\.$/);if(!m)return true;const normalized=m[1].replace(/^http:\s*\/{1,2}/,"http://");if(!cancelledPrefetches.has(normalized))return true;console.log("Confirmed cancelled speculative prefetch: "+normalized);return false;});if(unexpected.length)failures.push(name+" browser exceptions: "+unexpected.join(" | "));
  }finally{await browser.close();}
 }
 assert.ok(requestCount>0,"Compiled website did not use the local mock API");
 console.log("Synthetic read-only API requests: "+requestCount);
 assert.deepEqual(failures,[],"Mobile website acceptance findings");
}finally{app.kill();await new Promise(r=>mock.close(r));}
