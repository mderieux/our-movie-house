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
  "to kill a mockingbird":["Southern porch supper","Deviled eggs","Chicken and vegetables with biscuits","Peach cobbler","Sweet or unsweetened tea","Simple porch-inspired decor; avoid romanticizing segregation"],
  "arsenic and old lace":["Brooklyn parlor supper","Cucumber sandwiches","Chicken or vegetable pie","Lemon cake","Elderflower soda","Lace doilies and autumn decor; label every drink clearly"],
  "ball of fire":["Encyclopedia club café","Cheese straws","Tomato soup and toasties","Chocolate cake","Cream soda","Dictionary place cards and jazz motifs"],
  "bend of the river":["Pioneer trail supper","Corn muffins","White bean stew","Berry cobbler","Apple cider","Rustic baskets and trail-map cards"],
  "brewster's millions":["Millionaire on a budget","Cheese toasts","Macaroni and cheese","Chocolate coins","Sparkling apple juice","Play-money place cards"],
  "bringing up baby":["Country estate picnic","Cucumber rounds","Chicken salad croissants","Spotted cookies","Lemon soda","Leopard-pattern paper and garden flowers"],
  "citizen kane":["Newspaper magnate reception","Stuffed mushrooms","Roast beef or mushroom roast","Chocolate cakes","Sparkling pear juice","Newspaper headlines and elegant linens"],
  "dark victory":["Garden estate supper","Herbed crackers","Chicken and garden vegetables","Lemon custard","Chamomile tea","Fresh flowers and soft lighting"],
  "dial m for murder":["London drawing room","Cheddar and chutney bites","Cottage pie","English trifle","Blackcurrant spritzer","Telephone-inspired place cards"],
  "double indemnity":["Los Angeles noir café","Cheese and crackers","Roast beef or mushroom sandwiches","Dark chocolate pudding","Black cherry soda","Black-and-white linens and vintage office motifs"],
  "friendly persuasion":["Harvest family table","Apple and cheese","Roast chicken, beans and biscuits","Apple butter cake","Apple cider","Plain linens and harvest baskets"],
  "gone with the wind":["Shared Southern-inspired supper","Cornbread","Roast chicken, greens and sweet potatoes","Peach crisp","Iced tea","Simple florals; discuss slavery rather than recreating plantation imagery"],
  "hatari!":["Wildlife observation picnic","Roasted chickpeas","Vegetable skewers and rice","Tropical fruit","Passionfruit cooler","Wildlife drawings and conservation discussion cards"],
  "holiday":["New Year's drawing room","Cheese puffs","Mini quiches","Chocolate truffles","Sparkling grape juice","Paper clocks and streamers"],
  "holiday inn":["Seasonal inn supper","Cheddar biscuits","Turkey or vegetable roast","Cranberry-orange cake","Spiced cranberry punch","Seasonal garlands; avoid the film's racist performance imagery"],
  "hondo":["Frontier camp supper","Cornbread","Pinto beans and grilled chicken","Fruit crumble","Lemon water","Simple rustic linens without stereotyped Indigenous imagery"],
  "how the west was won":["Cross-country trail meal","Oat crackers","Bean stew and biscuits","Apple hand pies","Root beer","Route-map cards and understated frontier decor"],
  "in a lonely place":["Hollywood bungalow café","Olives","Chicken or mushroom pasta","Espresso brownies","Decaf iced coffee","Screenplay menus and shaded lamps"],
  "it happened one night":["Road-trip picnic","Apple wedges","Sandwiches and potato salad","Oatmeal cookies","Lemonade","Road maps and bus-ticket cards"],
  "laura":["Manhattan gallery evening","Cream cheese canapés","Herbed chicken or vegetable tart","Chocolate mousse","Sparkling berry water","Portrait frames and elegant linens"],
  "made for each other":["Family kitchen","Cheese crackers","Chicken noodle soup","Rice pudding","Warm apple juice","Comfortable linens and family-photo motifs"],
  "mclintock!":["Ranch gathering","Corn chips and bean dip","Barbecue chicken or jackfruit and slaw","Cherry cobbler","Root beer","Checked linens and ranch signs"],
  "meet john doe":["Community supper","Vegetable sticks","Lentil soup and rolls","Molasses cookies","Iced tea","Neighborhood conversation cards"],
  "mr. deeds goes to town":["Small-town café","Cheddar and apple","Meatloaf or lentil loaf","Apple pie","Cream soda","Music-note cards and diner linens"],
  "mr. smith goes to washington":["Capitol lunch counter","Pretzel bites","Turkey or hummus clubs","Cherry pie","Lemonade","Capitol silhouettes and civic discussion cards"],
  "my darling clementine":["Tombstone frontier café","Cornbread","Beef or vegetable chili","Peach hand pies","Root beer","Weathered-paper menus and western town silhouettes"],
  "my favorite wife":["Seaside reunion picnic","Fruit skewers","Crab or chickpea salad sandwiches","Coconut cake","Pineapple spritzer","Sailboat cards and nautical stripes"],
  "my man godfrey":["Park Avenue supper club","Stuffed celery","Chicken à la king or mushroom cream toast","Vanilla custard","Cranberry spritzer","Art Deco patterns and elegant napkins"],
  "notorious":["Rio-inspired reception","Cheese bread","Black beans, rice and grilled vegetables","Coconut sweets","Passionfruit juice","Tropical flowers and reception decor"],
  "on the waterfront":["Harbor lunch counter","Crackers and cheese","Potato chowder and bread","Chocolate chip cookies","Decaf coffee","Striped linens and harbor photos"],
  "only angels have wings":["Airfield café","Plantain chips","Chicken and rice or vegetable bowls","Caramel flan","Lime soda","Vintage aviation route cards"],
  "penny serenade":["Record-shop supper","Cheese biscuits","Baked macaroni and vegetables","Bread pudding","Cream soda","Paper record labels"],
  "red river":["Cattle-drive cookout","Cornbread","Barbecue beef or smoky beans","Apple crisp","Root beer","Trail-map cards and checked linens"],
  "remember the night":["Winter road-trip supper","Warm pretzels","Roast chicken or bean casserole","Ginger cookies","Hot cider","Snowy route maps and holiday ribbons"],
  "rio bravo":["Western hotel supper","Chips and bean dip","Beef or mushroom stew","Apple turnovers","Root beer","Western hotel signs and guitar motifs"],
  "rope":["Apartment dinner reception","Cucumber canapés","Finger sandwiches and vegetable tart","Chocolate petit fours","Sparkling white grape juice","Formal buffet and skyline decorations"],
  "sahara":["Desert journey supper","Pita and hummus","Chickpea stew and rice","Date and oat bites","Mint lemonade","Desert landscape cards and a shared table"],
  "sergeant york":["Tennessee farmhouse table","Buttermilk biscuits","Roast chicken, greens and beans","Apple cake","Apple cider","Farmhouse linens and a discussion of conscience"],
  "seven brides for seven brothers":["Mountain barn gathering","Cheddar biscuits","Roast vegetables and chicken","Berry pie","Apple cider","Gingham and barn-dance motifs; discuss the film's treatment of consent"],
  "shadow of a doubt":["Santa Rosa family supper","Cheese and celery","Sunday roast or vegetable casserole","Chocolate cake","Iced tea","Family table settings and train-ticket cards"],
  "shane":["Homestead supper","Corn muffins","Bean stew and roasted potatoes","Apple crumble","Lemonade","Farmhouse linens and mountain silhouettes"],
  "sorry, wrong number":["Late-night city café","Crackers and dip","Grilled cheese and soup","Chocolate wafers","Decaf coffee","Telephone motifs and shaded lamps"],
  "stage door":["Theatrical boarding-house supper","Popcorn","Pasta and salad","Brownies","Lemon soda","Playbill menus and stage-curtain paper"],
  "stagecoach":["Travel-stop supper","Cornbread","Bean and potato stew","Dried-fruit cookies","Iced tea","Stagecoach route cards; avoid stereotyped Indigenous imagery"],
  "stella dallas":["Family comfort supper","Carrots and dip","Chicken or vegetable casserole","Vanilla cupcakes","Pink lemonade","Simple fabric and family-photo motifs"],
  "the awful truth":["Manhattan comedy supper","Cheese twists","Chicken or spinach quiche","Lemon tart","Cranberry soda","Art Deco linens and playful place cards"],
  "the best years of our lives":["Homecoming family supper","Deviled eggs","Roast chicken and vegetables","Apple pie","Iced tea","Simple welcoming table and reflection cards"],
  "the big sleep":["Los Angeles detective café","Olives and crackers","Turkey or mushroom melts","Chocolate cookies","Black cherry soda","Black-and-white bookshop-inspired decor"],
  "the far country":["Northern trail lodge","Cheese biscuits","Hearty potato and bean stew","Blueberry cobbler","Hot apple cider","Mountain maps and checked linens"],
  "the fbi story":["Office lunch counter","Pretzels","Club sandwiches","Oatmeal cookies","Lemonade","Vintage filing-card menus"],
  "the heiress":["New York drawing-room tea","Tea sandwiches","Herbed chicken or vegetable tart","Madeleines","Black tea","Lace and embroidered-paper motifs"],
  "the maltese falcon":["San Francisco detective supper","Sourdough crisps","Tomato soup and sandwiches","Dark chocolate truffles","Ginger ale","Black bird silhouettes and monochrome linens"],
  "the man who shot liberty valance":["Western town café","Biscuits and butter","Steak or mushroom pie","Apple cobbler","Root beer","Newspaper-style menus and civic discussion cards"],
  "the million pound note":["London café feast","Cheddar and crackers","Shepherd's or lentil pie","Victoria sponge","Black tea","Play banknotes and simple café settings"],
  "the more the merrier":["Washington shared apartment","Cheese and celery","Chicken or vegetable pot pie","Chocolate pudding","Lemonade","Roommate-themed place cards and cheerful linens"],
  "the naked spur":["Mountain trail supper","Cornbread","Bean stew and roasted potatoes","Dried-fruit crumble","Apple cider","Mountain route cards and rustic linens"],
  "the philadelphia story":["Estate garden party","Cucumber canapés","Chicken salad or vegetable quiche","Strawberry shortcake","Sparkling lemonade","Garden flowers and elegant paper place cards"],
  "the searchers":["Frontier travel supper","Corn muffins","Pinto beans and roasted vegetables","Apple hand pies","Iced tea","Landscape cards; discuss the film's racism and avoid stereotyped decor"],
  "the strange love of martha ivers":["Small-town noir supper","Cheese crackers","Mushroom or chicken pot pie","Dark chocolate cake","Black cherry soda","Monochrome factory-town silhouettes"],
  "tomorrow is forever":["Homecoming tea","Cheese scones","Chicken and rice casserole","Apricot cake","Chamomile tea","Family-table linens and understated flowers"],
  "twentieth century":["Broadway express dining car","Pretzel bites","Club sandwiches","Chocolate éclairs","Ginger ale","Train-ticket menus and theater playbills"],
  "you can't take it with you":["Eccentric family potluck","Popcorn and vegetables","Build-your-own baked potatoes","Assorted cookies","Lemonade","Colorful hobby-themed place cards"]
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
const menuLabels=["Appetizer or snack","Main course","Dessert","Nonalcoholic drink","Decor & atmosphere"];
function getMovieNightMenu(film:Film|null|undefined){
  const specific=themedMenus[film?.title?.trim().toLowerCase()??""];
  return {specific:!!specific,menu:specific??genreMenus[film?.genre_1?.toLowerCase()??""]??genreMenus[film?.genre_2?.toLowerCase()??""]??classicMenu};
}
function MovieNightMenu({film}:{film:Film|null|undefined}){
  const {specific,menu}=getMovieNightMenu(film);
  return <details><summary>Themed Movie Night menu &amp; atmosphere</summary>
    <h4>{menu[0]}</h4>
    <p className="detail-muted">{specific?"Film-inspired":"Genre-inspired or classic theater"} modern hosting ideas, not a verified historical meal or celebrity favorite.</p>
    <dl>{menuLabels.map((label,i)=><div key={label} style={{margin:"10px 0"}}><dt><strong>{label}</strong></dt><dd style={{margin:0}}>{menu[i+1]}</dd></div>)}</dl>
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
export function MovieNightPrintables({film,eventTitle,startsAt,cast=[],canHost=false}:{film:Film|null|undefined;eventTitle:string;startsAt:string;cast?:string[];canHost?:boolean}){
  const [error,setError]=useState("");
  const [includeMenu,setIncludeMenu]=useState(true);
  const suggested=getMovieNightMenu(film).menu;
  const [menu,setMenu]=useState<string[]>(()=>[...suggested]);
  const title=film?.title||"Our feature presentation";
  const year=film?.release_year;
  const details=[year,film?.runtime_minutes?film.runtime_minutes+" min":null,film?.mpaa_rating,[film?.genre_1,film?.genre_2].filter(Boolean).join(" / ")].filter(Boolean).join(" · ");
  function updateMenu(index:number,value:string){setMenu(items=>items.map((item,i)=>i===index?value:item));}
  function printProgram(){
    const win=window.open("","_blank");
    if(!win){setError("Your browser blocked the program window. Allow pop-ups and try again.");return;}
    setError("");
    win.opener=null;
    const poster=safePoster(film?.poster_url);
    const date=new Date(startsAt).toLocaleString(undefined,{dateStyle:"long",timeStyle:"short"});
    win.document.open();
    win.document.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapeHtml(title)+' — Movie Night Program</title><style>body{font:17px Georgia,serif;color:#26201d;background:#fff;margin:0;padding:24px}main{max-width:640px;margin:auto;text-align:center;border:3px double #55463e;padding:24px}h1{font-size:34px;margin:14px 0}h2{font-size:21px}img{max-width:180px;max-height:240px;object-fit:contain}p{line-height:1.45}ol{display:inline-block;text-align:left;line-height:1.65}button{padding:10px 18px;margin:0 auto 20px;display:block}hr{border:0;border-top:1px solid #999}@page{margin:12mm}@media print{button{display:none}body{padding:0}main{border:0}h2{break-after:avoid}li{break-inside:avoid}}</style></head><body><button id="print-program">Print / Save as PDF</button><main><p>OUR MOVIE HOUSE · SOUVENIR PROGRAM</p><hr><p>'+escapeHtml(eventTitle)+'</p><h1>'+escapeHtml(title)+'</h1><p>'+escapeHtml(details)+'</p>'+(poster?'<img alt="Film poster" referrerpolicy="no-referrer" src="'+escapeHtml(poster)+'">':'')+'<p>'+escapeHtml(date)+'</p>'+(film?.production_studio?'<p>Studio: '+escapeHtml(film.production_studio)+'</p>':'')+(cast.length?'<p>Featuring '+escapeHtml(cast.join(', '))+'</p>':'')+'<hr><h2>Suggested evening program</h2><ol><li>Welcome and optional vintage short</li><li>Introduction to the feature</li><li>Feature presentation</li><li>Optional discussion and trivia</li></ol>'+(includeMenu&&menu.slice(0,5).some(item=>item.trim())?'<hr><section style="break-inside:avoid"><h2>Tonight’s menu</h2>'+(menu[0].trim()?'<h3>'+escapeHtml(menu[0].trim())+'</h3>':'')+'<dl style="text-align:left">'+menuLabels.slice(0,4).map((label,i)=>menu[i+1].trim()?'<dt><strong>'+escapeHtml(label)+'</strong></dt><dd style="margin:0 0 8px">'+escapeHtml(menu[i+1].trim())+'</dd>':'').join('')+'</dl></section>':'')+'<hr><p>Celebrate classic cinema. Make memories together.</p></main></body></html>');
    win.document.close();
    win.document.getElementById("print-program")?.addEventListener("click",()=>win.print());
  }
  function printChecklist(){
    const win=window.open("","_blank");
    if(!win){setError("Your browser blocked the checklist window. Allow pop-ups and try again.");return;}
    setError("");
    win.opener=null;
    const date=new Date(startsAt).toLocaleString(undefined,{dateStyle:"long",timeStyle:"short"});
    const sections=[
      {heading:"Before the event",items:["Confirm guest count and RSVPs","Ask guests about allergies, dietary needs and accessibility","Confirm lawful access to the feature and any optional short","Choose pre- and post-movie discussion questions","Decide whether to include trivia or an optional biblical perspective","Check seating, captions, sound and screen"]},
      {heading:"Food and atmosphere",items:menuLabels.flatMap((label,i)=>menu[i+1].trim()?[label+": "+menu[i+1].trim()]:[]).concat(["Buy ingredients and plan portions","Prepare any optional Star Treats; check ingredients and allergens"])},
      {heading:"On movie night",items:["Set out refreshments and water","Test playback and adjust sound","Welcome guests and introduce the movie without spoilers","Enjoy the feature and optional discussion or trivia","Invite guests to log or rate the movie afterward"]},
      {heading:"After the event",items:["Put away equipment and clean up","Thank guests and note what worked for next time"]}
    ];
    const lists=sections.map(section=>'<section><h2>'+escapeHtml(section.heading)+'</h2><ul>'+section.items.map(item=>'<li><label><input type="checkbox"> '+escapeHtml(item)+'</label></li>').join('')+'</ul></section>').join('');
    win.document.open();
    win.document.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapeHtml(title)+' — Host Checklist</title><style>body{font:15px system-ui,sans-serif;color:#242424;background:white;margin:24px auto;padding:0 16px;max-width:760px}h1{font-size:28px;margin-bottom:6px}h2{font-size:18px;border-bottom:1px solid #aaa;margin:16px 0 6px;break-after:avoid}p{margin:6px 0}ul{padding:0;list-style:none;margin:0}li{margin:5px 0;break-inside:avoid}label{display:flex;gap:8px;align-items:baseline}input{flex-shrink:0;width:15px;height:15px}button{padding:10px 16px}footer{margin-top:14px;font-size:12px}@page{margin:12mm}@media print{button{display:none}body{margin:0;padding:0;font-size:12px}h1{font-size:23px}h2{font-size:15px;margin:10px 0 4px}li{margin:3px 0}}</style></head><body><button id="print-checklist">Print / Save as PDF</button><p>OUR MOVIE HOUSE · HOST PREPARATION</p><h1>'+escapeHtml(title)+'</h1><p>'+escapeHtml(eventTitle)+' · '+escapeHtml(date)+'</p>'+(menu[0].trim()?'<p>Menu theme: '+escapeHtml(menu[0].trim())+'</p>':'')+'<p>Guest count: __________ &nbsp; Notes: ______________________________</p>'+lists+'<footer>Menu ideas are modern hosting suggestions. Choose only the optional activities that suit your group. No private guest details or location are included.</footer></body></html>');
    win.document.close();
    win.document.getElementById("print-checklist")?.addEventListener("click",()=>win.print());
  }
  return <section className="omh-event-section" aria-label="Movie Night printables">
    <h4 style={{margin:"8px 0"}}>Movie Night printables</h4>
    <details className="omh-film-next-details">
      <summary>Customize printable souvenir menu</summary>
      <p>Start with the film-inspired suggestions or edit them to match what you are serving. Leave a course blank to omit it. Changes apply to both printouts for this visit only.</p>
      <div className="account-form">
        {["Menu title",...menuLabels].slice(0,canHost?6:5).map((label,i)=><label key={label}>{label}<input type="text" value={menu[i]} maxLength={160} onChange={e=>updateMenu(i,e.target.value)}/></label>)}
        <button type="button" className="button-secondary" onClick={()=>setMenu([...suggested])}>Restore suggested menu</button>
      </div>
    </details>
    <label style={{display:"flex",alignItems:"center",gap:8,margin:"12px 0"}}><input type="checkbox" checked={includeMenu} onChange={e=>setIncludeMenu(e.target.checked)}/> Include menu in souvenir program</label>
    <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
      <button type="button" className="button-secondary" onClick={printProgram}>Open printable souvenir program</button>
      {canHost&&<button type="button" className="button-secondary" onClick={printChecklist}>Open host checklist</button>}
    </div>
    {canHost&&<p className="detail-muted">The host checklist includes your edited food and atmosphere selections. Check items on screen or print them.</p>}
    {error&&<p role="alert">{error}</p>}
  </section>;
}

export default function HollywoodExperience({film,experiences=[],experienceError=false,stage}:{stage:"before"|"screening";film:Film|null|undefined;experiences?:Experience[];experienceError?:boolean}){
  const title=film?.title||"Our feature presentation";
  const year=film?.release_year;
  const curated=(category:string)=>experiences.filter(e=>e.category===category);
  const show=(categories:string[])=>experiences.filter(e=>categories.includes(e.category)).map(e=><article key={e.id} style={{margin:"12px 0"}}><h4>{e.title}</h4><p>{e.description}</p>{e.source_url.startsWith("https://")&&<a href={e.source_url} target="_blank" rel="noopener noreferrer">{e.source_label} — source</a>}</article>);
  const query=encodeURIComponent(title+(year?" "+year:""));
  return <details className="omh-event-section omh-beyond-screen">
    <summary>{stage==="before"?"The Hollywood Experience — preparations":"The Hollywood Experience — preshow"} <small className="detail-muted">Optional</small></summary>
    <p>Make your movie night feel like an evening at a classic theater. Choose only what your guests would enjoy.</p>{experienceError&&<p role="status">Film-specific history is temporarily unavailable; general archive links remain available.</p>}
    {stage==="screening"&&<details><summary>Vintage cartoons, shorts &amp; newsreels</summary>{show(["preshow"])}<p>Choose a short before the feature. These are archival collections, not verified original pairings with this film.</p><ul>{archiveLinks.map(a=><li key={a.url}><a href={a.url} target="_blank" rel="noopener noreferrer">{a.title}</a> — {a.note}</li>)}</ul><p className="detail-muted">Preview material for age suitability and check each item's access and usage terms.</p></details>}
    {stage==="before"&&<MovieNightMenu film={film}/>}
    {stage==="screening"&&<details><summary>Hollywood soundtracks &amp; period music</summary>{show(["music"])}<p>Explore historic recordings to set the mood. These are archive recordings, not necessarily the original film soundtrack.</p><a href="https://www.loc.gov/collections/national-jukebox/about-this-collection/" target="_blank" rel="noopener noreferrer">Library of Congress National Jukebox</a></details>}
    {stage==="before"&&<details><summary>Release-era newspapers &amp; premiere research</summary>{show(["release","archive"])}<p>Explore original advertisements, reviews and historical context{year?" around "+year:""}. Ticket prices are shown only when supported by verified records.</p><a href={"https://www.loc.gov/collections/chronicling-america/?q="+query} target="_blank" rel="noopener noreferrer">Search historic newspapers for this film</a></details>}
    {stage==="screening"&&<details><summary>The Director's Chair</summary>{show(["director"])}<p>Suggested spoiler-free host introduction: Welcome to our screening of {title}{year?" ("+year+")":""}. As we watch, notice the performances, visual storytelling and the choices that make this film distinctive. We'll share our thoughts afterward.</p>{!curated("director").length&&<p className="detail-muted">A film-specific introduction has not yet been curated.</p>}</details>}
    {stage==="before"&&<details><summary>Hollywood Then and Now — locations</summary>{show(["location"])}{!curated("location").length&&<p className="detail-muted">No verified location notes yet.</p>}<p className="detail-muted">Story settings are distinguished from production locations. Present-day comparisons are added only when verified.</p></details>}
  </details>;
}
