"use client";

import {useState} from "react";

type Film={title?:string|null;release_year?:number|null;runtime_minutes?:number|null;poster_url?:string|null;genre_1?:string|null;genre_2?:string|null;mpaa_rating?:string|null;production_studio?:string|null};
type Experience={id:string;category:string;title:string;description:string;source_label:string;source_url:string};
type Menu = readonly [string,string,string,string,string,string];
const themedMenus:Record<string,Menu>={
  "casablanca":["Rick's café-inspired evening","Olives and flatbread","Moroccan-inspired chicken or chickpea tagine","Orange slices with cinnamon","Mint tea","Café-style table linens and soft instrumental music"],
  "roman holiday":["Roman sidewalk café","Bruschetta","Pasta primavera","Gelato","Sparkling lemon water","Italian café-style tables and travel postcards"],
  "the shop around the corner":["Budapest shop-window Christmas","Savory cheese pastries","Hungarian-inspired paprika chicken or mushrooms","Apricot jam cookies","Hot chocolate","Gift boxes, ribbons and warm shop-window lighting"],
  "the quiet man":["Irish village supper","Brown bread and cheese","Irish-style stew","Apple crumble","Irish breakfast tea","Green linens and a village-pub-inspired table"],
  "where eagles dare":["Alpine lodge","Pretzel bites","Potato soup and grilled cheese","Apple strudel","Warm spiced apple juice","Snowflake decorations and mountain postcards"],
  "rear window":["Courtyard picnic","Cheese and crackers","Sandwiches and potato salad","Ice cream cups","Fresh lemonade","A city courtyard-inspired table and miniature window frames"],
  "the thin man":["Art Deco supper club","Stuffed celery","Mini beef or mushroom sliders","Chocolate mousse","Sparkling cranberry-lime mocktails","Art Deco patterns and cocktail-style glasses"],
  "white christmas":["Vermont holiday inn","Cheese twists","Roast chicken and mashed potatoes","Snowball cookies","Peppermint cocoa","Evergreen garlands and white paper snowflakes"],
  "christmas in connecticut":["Country Christmas kitchen","Deviled eggs","Roast turkey and vegetables","Gingerbread","Mulled cider without alcohol","Checked linens and festive recipe cards"],
  "it's a wonderful life":["Bedford Falls gathering","Cheese ball and crackers","Chicken pot pie","Christmas sugar cookies","Hot cocoa","Paper stars and a small village display"],
  "singin' in the rain":["Hollywood musical premiere","Popcorn cups","Mini sandwiches","Lemon cupcakes","Sparkling lemonade","Yellow umbrellas and a pretend red carpet"],
  "the magnificent seven":["Western village supper","Chips and salsa","Bean and vegetable tacos","Cinnamon sugar churros","Hibiscus iced tea","Bandana napkins and colorful table linens"],
  "to catch a thief":["French Riviera picnic","Olives and baguette slices","Niçoise-inspired salad or vegetable tart","Lemon madeleines","Sparkling grape juice","Blue and white linens and Riviera-inspired postcards"],
  "charade":["Paris café mystery","Mini croissants","Quiche and green salad","Chocolate éclairs","Café au lait or decaf","Black-and-white Paris postcards"],
  "vertigo":["San Francisco evening","Sourdough toast","Tomato and vegetable soup","Chocolate squares","Ginger ale","Green accents and vintage city postcards"],
  "north by northwest":["Cross-country dining car","Cheese and crackers","Club sandwiches","Apple pie","Iced tea","Train-ticket place cards"],
  "a raisin in the sun":["Chicago family table","Vegetable soup cups","Baked chicken, greens and rice","Peach cobbler","Lemonade","A welcoming shared table with family conversation prompts"],
  "12 angry men":["City lunch counter","Pretzels","Deli sandwiches","Black-and-white cookies","Iced tea","Simple diner-style place settings"],
  "my foolish heart":["Classic dinner at home","Garden salad","Spiced pot roast and root vegetables","Chocolate pudding","Sparkling apple juice","Soft lighting and vintage-style tableware"],
  "the big heat":["Film-noir supper","Tomato soup shooters","Grilled salmon or vegetable sandwiches","Dark chocolate brownies","Ginger beer without alcohol","Black-and-white table accents"],
  "the treasure of the sierra madre":["Mountain adventure supper","Corn chips and salsa","Bean and vegetable chili","Cinnamon cookies","Lime agua fresca","Trail-map place cards"],
  "high noon":["Western noon-day lunch","Cornbread bites","Chili and baked potatoes","Apple cobbler","Sarsaparilla-style soda","A clock centerpiece and rustic linens"],
  "his girl friday":["Newsroom lunch break","Pretzel twists","Deli sandwiches","Donut holes","Coffee or decaf","Mock newspaper headlines and typewriter-style signs"],
  "harvey":["Whimsical garden gathering","Carrot sticks and dip","Tea sandwiches","Carrot cake","Sparkling lemonade","Rabbit silhouettes and garden-party napkins"],
  "the african queen":["River adventure picnic","Plantain chips","Grilled vegetable and chicken skewers","Pineapple slices","Ginger-lime cooler","River-map place cards and simple greenery"],
  "the grapes of wrath":["Simple shared supper","Cornbread","Bean stew","Apple slices with cinnamon","Water or iced tea","A modest communal table; keep the film's hardship in mind"],
  "to kill a mockingbird":["Southern porch supper","Deviled eggs","Chicken and vegetables with biscuits","Peach cobbler","Sweet or unsweetened tea","Simple porch-inspired decor; avoid romanticizing segregation"]
};
const genreMenus:Record<string,Menu>={
  "western":["Trail supper","Cornbread bites","Bean chili or roasted vegetables","Apple cobbler","Root beer","Rustic table linens and bandana napkins"],
  "film noir":["Midnight café","Cheese and crackers","Grilled cheese and tomato soup","Dark chocolate brownies","Black cherry soda","Black-and-white table decor"],
  "mystery":["Mystery supper","Stuffed mushrooms","Savory hand pies and salad","Chocolate mousse","Ginger ale","Clue-card place settings"],
  "comedy":["Vintage soda fountain","Popcorn","Mini sliders or veggie sliders","Ice cream sundaes","Root beer floats","Striped napkins and soda fountain signs"],
  "musical":["Premiere party","Cheese twists","Tea sandwiches","Colorful cupcakes","Sparkling lemonade","Music-note decorations and a red carpet"],
  "holiday":["Holiday gathering","Cheese and crackers","Roast chicken or vegetable pot pie","Sugar cookies","Hot cocoa","Seasonal greenery and paper stars"],
  "adventure":["Adventure picnic","Trail mix with nut-free alternative","Grilled skewers and rice","Fruit cups","Limeade","Map-inspired place cards"],
  "war":["Simple supper","Vegetable soup cups","Roast vegetables and chicken","Bread pudding","Tea","Understated period-inspired linens"]
};
const classicMenu:Menu=["Classic theater supper","Buttered popcorn","Chicken or vegetable pot pie","Chocolate pudding","Homemade lemonade","Vintage ticket-style place cards and warm lighting"];
function MovieNightMenu({film}:{film:Film|null|undefined}){
  const key=film?.title?.trim().toLowerCase()??"";
  const specific=themedMenus[key];
  const menu=specific??genreMenus[film?.genre_1?.toLowerCase()??""]??genreMenus[film?.genre_2?.toLowerCase()??""]??classicMenu;
  return <details><summary>Themed Movie Night menu &amp; atmosphere</summary>
    <h4>{menu[0]}</h4>
    <p className="detail-muted">{specific?"Film-inspired":"Genre-inspired or classic theater"} modern hosting ideas, not a verified historical meal or celebrity favorite.</p>
    <dl>{["Appetizer or snack","Main course","Dessert","Nonalcoholic drink","Decor & atmosphere"].map((label,i)=><div key={label} style={{margin:"10px 0"}}><dt><strong>{label}</strong></dt><dd style={{margin:0}}>{menu[i+1]}</dd></div>)}</dl>
    <p className="detail-muted">Adapt to guests’ allergies, dietary preferences and age. The separate Star Treats section contains sourced celebrity food connections.</p>
  </details>;
}

const archiveLinks=[
  {title:"Origins of American Animation",url:"https://www.loc.gov/collections/origins-of-american-animation/about-this-collection/",note:"Early animated shorts, 1900–1921."},
  {title:"National Screening Room",url:"https://www.loc.gov/collections/national-screening-room/about-this-collection/",note:"Browse historic films and shorts."},
  {title:"National Archives newsreels",url:"https://www.archives.gov/research/motion-pictures/newsreels",note:"Explore historical newsreel collections; not every item is available online."}
];
const escapeHtml=(value:unknown)=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
function safePoster(value?:string|null){
  if(!value)return "";
  try{const url=new URL(value,window.location.origin);return url.protocol==="https:"||url.origin===window.location.origin?url.href:"";}catch{return "";}
}
export default function HollywoodExperience({film,eventTitle,startsAt,cast=[],experiences=[],experienceError=false}:{film:Film|null|undefined;eventTitle:string;startsAt:string;cast?:string[];experiences?:Experience[];experienceError?:boolean}){
  const [error,setError]=useState("");
  const title=film?.title||"Our feature presentation";
  const year=film?.release_year;
  const details=[year,film?.runtime_minutes?film.runtime_minutes+" min":null,film?.mpaa_rating,[film?.genre_1,film?.genre_2].filter(Boolean).join(" / ")].filter(Boolean).join(" · ");
  const curated=(category:string)=>experiences.filter(e=>e.category===category);
  const show=(categories:string[])=>experiences.filter(e=>categories.includes(e.category)).map(e=><article key={e.id} style={{margin:"12px 0"}}><h4>{e.title}</h4><p>{e.description}</p>{e.source_url.startsWith("https://")&&<a href={e.source_url} target="_blank" rel="noopener noreferrer">{e.source_label} — source</a>}</article>);
  function printProgram(){
    const win=window.open("","_blank");
    if(!win){setError("Your browser blocked the program window. Allow pop-ups and try again.");return;}
    setError("");
    win.opener=null;
    const poster=safePoster(film?.poster_url);
    const date=new Date(startsAt).toLocaleString(undefined,{dateStyle:"long",timeStyle:"short"});
    win.document.open();
    win.document.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapeHtml(title)+' — Movie Night Program</title><style>body{font:17px Georgia,serif;color:#26201d;background:#fff;margin:0;padding:24px}main{max-width:640px;margin:auto;text-align:center;border:3px double #55463e;padding:24px}h1{font-size:34px;margin:14px 0}h2{font-size:21px}img{max-width:180px;max-height:240px;object-fit:contain}p{line-height:1.45}ol{display:inline-block;text-align:left;line-height:1.65}button{padding:10px 18px;margin:0 auto 20px;display:block}hr{border:0;border-top:1px solid #999}@page{margin:12mm}@media print{button{display:none}body{padding:0}main{break-inside:avoid}}</style></head><body><button id="print-program">Print / Save as PDF</button><main><p>OUR MOVIE HOUSE · SOUVENIR PROGRAM</p><hr><p>'+escapeHtml(eventTitle)+'</p><h1>'+escapeHtml(title)+'</h1><p>'+escapeHtml(details)+'</p>'+(poster?'<img alt="Film poster" referrerpolicy="no-referrer" src="'+escapeHtml(poster)+'">':'')+'<p>'+escapeHtml(date)+'</p>'+(film?.production_studio?'<p>Studio: '+escapeHtml(film.production_studio)+'</p>':'')+(cast.length?'<p>Featuring '+escapeHtml(cast.join(', '))+'</p>':'')+'<hr><h2>Suggested evening program</h2><ol><li>Welcome and optional vintage short</li><li>Introduction to the feature</li><li>Feature presentation</li><li>Optional discussion and trivia</li></ol><hr><p>Celebrate classic cinema. Make memories together.</p></main></body></html>');
    win.document.close();
    win.document.getElementById("print-program")?.addEventListener("click",()=>win.print());
  }
  const query=encodeURIComponent(title+(year?" "+year:""));
  return <details className="omh-event-section omh-beyond-screen">
    <summary>The Hollywood Experience <small className="detail-muted">Optional</small></summary>
    <p>Make your movie night feel like an evening at a classic theater. Choose only what your guests would enjoy.</p>{experienceError&&<p role="status">Film-specific history is temporarily unavailable; general archive links remain available.</p>}
    <details><summary>Vintage cartoons, shorts &amp; newsreels</summary>{show(["preshow"])}<p>Choose a short before the feature. These are archival collections, not verified original pairings with this film.</p><ul>{archiveLinks.map(a=><li key={a.url}><a href={a.url} target="_blank" rel="noopener noreferrer">{a.title}</a> — {a.note}</li>)}</ul><p className="detail-muted">Preview material for age suitability and check each item's access and usage terms.</p></details>
    <MovieNightMenu film={film}/>
    <details><summary>Printable souvenir program</summary><p>Includes the feature, available poster and film details, date, available cast and a suggested evening schedule. No guest names, address or invitations are included.</p><button type="button" className="button-secondary" onClick={printProgram}>Open printable program</button>{error&&<p role="alert">{error}</p>}</details>
    <details><summary>Hollywood soundtracks &amp; period music</summary>{show(["music"])}<p>Explore historic recordings to set the mood. These are archive recordings, not necessarily the original film soundtrack.</p><a href="https://www.loc.gov/collections/national-jukebox/about-this-collection/" target="_blank" rel="noopener noreferrer">Library of Congress National Jukebox</a></details>
    <details><summary>Release-era newspapers &amp; premiere research</summary>{show(["release","archive"])}<p>Explore original advertisements, reviews and historical context{year?" around "+year:""}. Ticket prices are shown only when supported by verified records.</p><a href={"https://www.loc.gov/collections/chronicling-america/?q="+query} target="_blank" rel="noopener noreferrer">Search historic newspapers for this film</a></details>
    <details><summary>The Director's Chair</summary>{show(["director"])}<p>Suggested spoiler-free host introduction: Welcome to our screening of {title}{year?" ("+year+")":""}. As we watch, notice the performances, visual storytelling and the choices that make this film distinctive. We'll share our thoughts afterward.</p>{!curated("director").length&&<p className="detail-muted">A film-specific introduction has not yet been curated.</p>}</details>
    <details><summary>Hollywood Then and Now — locations</summary>{show(["location"])}{!curated("location").length&&<p className="detail-muted">No verified location notes yet.</p>}<p className="detail-muted">Story settings are distinguished from production locations. Present-day comparisons are added only when verified.</p></details>
  </details>;
}
