// Only fictional guests and loopback data. Never point this test at production.
import assert from "node:assert/strict";
import {createHash,randomBytes} from "node:crypto";
import {createServer} from "node:http";
import {spawn} from "node:child_process";
import {createRequire} from "node:module";
import {resolve,join} from "node:path";
const {chromium}=createRequire(join(resolve(process.argv[2]),"package.json"))("playwright");
const api="http://127.0.0.1:43138",base="http://127.0.0.1:43139";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,api);
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,"build-only-placeholder");
assert.equal(process.env.SUPABASE_SERVICE_ROLE_KEY,"synthetic-fixture-only");
const id=n=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
const token=randomBytes(32).toString("hex");
const hash=createHash("sha256").update(token).digest("hex");
const film={id:id(1),title:"Casablanca",release_year:1942,genre_1:"Drama",genre_2:"Romance",runtime_minutes:102,poster_url:null,production_studio:"Fixture studio",mpaa_rating:"PG",major_themes:"Loyalty",central_message:"Sacrifice"};
const event={id:id(2),title:"Fixture Movie Night",movie_id:film.id,host_id:id(3),starts_at:new Date(Date.now()+86400000).toISOString(),location:"Fixture room",notes:"Fixture notes",cancelled:false,discussion_questions:null,biblical_perspective:{movie_id:film.id,enabled:true}};
const guest={id:id(4),event_id:event.id,email:"guest@example.invalid",response:"pending",message:"Fixture invitation",revoked_at:null};
const credential={guest_id:guest.id,token_hash:hash,expires_at:new Date(Date.now()+172800000).toISOString()};
const comments=[];
const rows={movies:[film],profiles:[{id:event.host_id,display_name:"Fixture Host"}],omh_external_guest_credentials:[credential],omh_external_movie_night_guests:[guest],movie_nights:[event],omh_external_invitation_suppressions:[],omh_film_experiences:[{id:id(5),movie_id:film.id,category:"director",title:"Fixture introduction",description:"Fixture historical record",source_label:"Fixture source",source_url:"https://example.invalid"}],movie_credits:[{movie_id:film.id,person_id:id(6),credit_type:"Actor",billing_order:1,person:{name:"Fixture Star"}}],omh_star_treats:[{id:id(7),person_id:id(6),treat_name:"Fixture dessert",association:"attributed_recipe",historical_context:"Fixture history",serving_suggestion:"Fixture serving",source_label:"Fixture source",source_url:"https://example.invalid"}],omh_film_trivia:[{id:id(8),movie_id:film.id,prompt:"Fixture trivia question",answer:"Fixture answer",explanation:"Fixture explanation",source_url:null}]};
let triviaReads=0;
const mock=createServer(async(req,res)=>{
 const url=new URL(req.url,api),table=url.pathname.split("/").at(-1);
 const reply=(status,data)=>{res.writeHead(status,{"Content-Type":"application/json"});res.end(JSON.stringify(data));};
 try{
 if(url.pathname.startsWith("/auth/v1/"))return reply(401,{code:"session_not_found",message:"Guest only"});
 if(!url.pathname.startsWith("/rest/v1/"))return reply(404,{});
 let body={};if(["POST","PATCH"].includes(req.method)){let chunks="";for await(const c of req)chunks+=c;body=JSON.parse(chunks||"{}");}
 if(url.pathname.includes("/rpc/")){
  if(table==="omh_external_movie_night_roster"&&body.p_guest===guest.id)return reply(200,[{event_id:event.id,guest_name:"Fixture Host",response:"hosting",guest_role:"host",is_you:false},{event_id:event.id,guest_name:"Guest 1",response:guest.response,guest_role:"guest",is_you:true}]);
  if(table==="omh_guest_event_thread"&&body.p_event===event.id&&body.p_guest===guest.id)return reply(200,comments);
  if(table==="omh_post_guest_event_comment"&&body.p_event===event.id&&body.p_guest===guest.id&&!event.cancelled){comments.push({id:id(10),author:"Guest 1",body:body.p_body,created_at:new Date().toISOString(),is_you:true,can_remove:true});return reply(200,id(10));}
  return reply(403,{message:"Unrecognized fixture RPC"});
 }
 if(table==="omh_film_trivia")triviaReads++;
 let result=[...(rows[table]??[])];
 for(const [key,value] of url.searchParams){if(value.startsWith("eq."))result=result.filter(r=>String(r[key])===value.slice(3));if(value.startsWith("in.("))result=result.filter(r=>value.slice(4,-1).split(",").includes(String(r[key])));if(value==="is.null")result=result.filter(r=>r[key]==null);}
 if(req.method==="PATCH"){if(table!=="omh_external_movie_night_guests"||result.length!==1||result[0].id!==guest.id||!["going","maybe","declined"].includes(body.response))return reply(403,{});Object.assign(guest,body);}
 else if(!["GET","HEAD"].includes(req.method))return reply(405,{});
 res.setHeader("Content-Range",result.length?"0-"+(result.length-1)+"/"+result.length:"*/0");
 if(req.method==="HEAD"){res.writeHead(200);return res.end();}
 if((req.headers.accept??"").includes("application/vnd.pgrst.object+json"))return reply(result.length===1?200:406,result.length===1?result[0]:{code:"PGRST116",message:"Not found"});
 return reply(200,result);
 }catch(e){console.error("Fixture request failed",e.message);return reply(500,{});}
});
await new Promise((ok,fail)=>{mock.once("error",fail);mock.listen(43138,"127.0.0.1",ok);});
const app=spawn(process.execPath,[join(process.cwd(),"node_modules/next/dist/bin/next"),"start","--hostname","127.0.0.1","--port","43139"],{env:process.env,stdio:"inherit"});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(base)).ok)break;}catch{}if(i===99)throw Error("App not ready");await new Promise(r=>setTimeout(r,200));}
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
 await context.route(url=>url.origin!==base&&url.origin!==api&&url.protocol!=="data:"&&url.protocol!=="about:",route=>route.abort());
 const page=await context.newPage();page.setDefaultTimeout(15000);
 const path="/events/guest/"+token;
 const open=async()=>{const r=await page.goto(base+path);assert.equal(r?.status(),200);await page.getByRole("heading",{name:"Fixture Movie Night",exact:true}).waitFor();await page.waitForLoadState("networkidle");};
 await open();
 assert.ok(await page.getByText("Add to Calendar",{exact:true}).isVisible());
 assert.ok(await page.getByRole("heading",{name:"Beyond the Screen",exact:true}).isVisible());
 assert.equal(await page.getByText("Customize discussion questions",{exact:true}).count(),0);
 assert.equal(await page.getByText("Questions become available after the scheduled screening ends.").count(),1);
 assert.equal(triviaReads,0,"Pre-screening trivia must not be queried");
 const roster=page.getByRole("region",{name:"Event guest list"});await roster.locator("summary").click();assert.ok(await roster.getByText("Guest 1 (you)",{exact:true}).isVisible());
 await page.getByRole("button",{name:"Going",exact:true}).click();await page.getByText("Your RSVP has been saved.",{exact:true}).waitFor();assert.equal(guest.response,"going");
 await page.getByLabel("Join the conversation").fill("Fixture comment");await page.getByRole("button",{name:"Post Comment",exact:true}).click();await page.getByText("Fixture comment",{exact:true}).waitFor();assert.equal(comments.length,1);
 const calendar=await context.request.get(base+path+"/calendar");assert.equal(calendar.status(),200);assert.match(calendar.headers()["content-type"],/text\/calendar/);const ics=await calendar.text();assert.match(ics,/BEGIN:VCALENDAR/);assert.match(ics,/SUMMARY:Fixture Movie Night/);assert.ok(!ics.includes(guest.email)&&!ics.includes(token)&&!ics.includes(event.location));
 await page.locator("summary").filter({hasText:"The Hollywood Experience"}).click();
 await page.getByText("Printable souvenir program",{exact:true}).click();
 const programPromise=page.waitForEvent("popup");await page.getByRole("button",{name:"Open printable program",exact:true}).click();const program=await programPromise;await program.getByRole("heading",{name:"Casablanca",exact:true}).waitFor();assert.ok(!(await program.locator("body").innerText()).includes(event.location));await program.close();
 // Intercept only print dialogs, not generated markup, to inspect the real printable guide.
 await page.evaluate(()=>{const original=window.open.bind(window);window.open=(...args)=>{const w=original(...args);if(w)w.print=()=>{};return w;};});
 const guidePromise=page.waitForEvent("popup");await page.getByRole("button",{name:"Print discussion guide",exact:true}).click();const guide=await guidePromise;await guide.getByRole("heading",{name:"Beyond the Screen",exact:true}).waitFor();assert.ok(await guide.getByRole("heading",{name:"A Biblical Perspective",exact:true}).isVisible());await guide.close();
 event.biblical_perspective={movie_id:film.id,enabled:false};event.starts_at=new Date(Date.now()-10800000).toISOString();
 await open();assert.equal(await page.getByText("A Biblical Perspective",{exact:false}).count(),0);
 await page.locator("summary").filter({hasText:"Post-Movie Trivia"}).click();assert.ok(await page.getByText("Fixture trivia question",{exact:true}).isVisible());await page.getByText("Reveal answer",{exact:true}).click();assert.ok(await page.getByText("Fixture answer",{exact:true}).isVisible());assert.ok(triviaReads>0);
 assert.equal((await context.request.get(base+path+"/calendar")).status(),404);
 event.cancelled=true;await open();assert.ok(await page.getByText("This movie night has been cancelled.",{exact:true}).isVisible());assert.equal(await page.getByRole("button",{name:"Post Comment",exact:true}).count(),0);
 guest.revoked_at=new Date().toISOString();await page.goto(base+path);await page.getByRole("heading",{name:"Invitation unavailable",exact:true}).waitFor();assert.equal((await context.request.get(base+path+"/calendar")).status(),404);
 console.log("Isolated guest invitation, RSVP, comment, calendar privacy, printable guides, spoiler gating and revoked access passed");
}finally{if(browser)await browser.close();app.kill();mock.closeAllConnections();await new Promise(r=>mock.close(r));}
