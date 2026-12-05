import {createClient} from "../../../lib/supabase/server";
import type {OwnedTitle} from "../../../lib/ownership";
import {makeCollectionWorkbook} from "../../../lib/collection-xlsx";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff"};
export async function GET(){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)return new Response("Sign in required",{status:401,headers});
 const rows:OwnedTitle[]=[];
 try{
  for(let offset=0;offset<100000;offset+=500){
   const {data,error}=await s.from("omh_collection_titles").select("kind,film_id,title,release_year,edition_count,copy_count,formats").gt("copy_count",0).order("title").order("release_year").order("kind").order("film_id").range(offset,offset+499);
   if(error)throw Error("Collection unavailable");
   rows.push(...((data??[]) as OwnedTitle[]));if((data??[]).length<500)break;
   if(offset===99500)throw Error("Collection exceeds download limit");
  }
  const snapshot=new Date().toISOString().slice(0,10);
  const workbook=makeCollectionWorkbook([{name:"My owned movies",rows:[["Title","Release year","Owned formats","Total copies","Catalog status"],...rows.map(r=>[r.title,r.release_year,r.formats.join(", "),Number(r.copy_count),r.kind==="personal"?"Private title":"Public catalog"])]},{name:"About this list",rows:[["Our Movie House — Private shopping checklist"],["Snapshot date",snapshot],["Owned titles",rows.length],["Open in Google Sheets or Excel. Make available offline before leaving home."],["This is a personal inventory snapshot, not a live connection. No match does not prove non-ownership."],["Family shared inventory is downloaded separately. Keep this file private."]]}]);
  return new Response(new Uint8Array(workbook),{headers:{...headers,"Content-Type":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","Content-Disposition":'attachment; filename="our-movie-house-shopping-'+snapshot+'.xlsx"'}});
 }catch{return new Response("Collection download unavailable",{status:503,headers});}
}
