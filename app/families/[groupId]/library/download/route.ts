import {createClient} from "../../../../lib/supabase/server";
import {ownershipFormats,uuidPattern} from "../../../../lib/ownership";

export const dynamic="force-dynamic";
const privateHeaders={"Cache-Control":"private, no-store, max-age=0","Pragma":"no-cache","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"no-referrer"};
function fail(message:string,status:number){return new Response(message,{status,headers:{...privateHeaders,"Content-Type":"text/plain; charset=utf-8"}});}
type Row={title:string;release_year:number|null;owner_name:string;format:string;edition:string|null;quantity:number;kind:string};
function cell(value:string|number|null){
  let text=String(value??"");
  // Neutralize spreadsheet formulas even when preceded by spaces or control characters.
  if(typeof value==="string"&&(/^[\s\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]*[=+\-@＝＋－＠]/u.test(text)||/^[\t\r\n]/.test(text)))text="'"+text;
  return '"'+text.replace(/"/g,'""')+'"';
}
export async function GET(request:Request,{params}:{params:Promise<{groupId:string}>}){
  const {groupId}=await params;if(!uuidPattern.test(groupId))return fail("Family library not found.",404);
  const s=await createClient(),{data:{user}}=await s.auth.getUser();
  if(!user)return fail("Sign in to download a family inventory.",401);
  const p=new URL(request.url).searchParams,q=(p.get("q")??"").trim().slice(0,200),format=p.get("format")??"",owner=p.get("owner")??"",genre=(p.get("genre")??"").trim(),decade=p.get("decade")??"";
  if((format&&!ownershipFormats.some(f=>f===format))||(owner&&!uuidPattern.test(owner))||genre.length>100||(decade&&!/^(18[89]0|19[0-9]0|20[0-9]0|2100)$/.test(decade)))return fail("Invalid library filters.",400);
  const {data,error}=await s.rpc("omh_family_library_export",{p_group:groupId,p_query:q,p_format:format,p_owner:owner||null,p_genre:genre,p_decade:decade?Number(decade):null});
  if(error)return fail(error.code==="42501"?"Family library access denied.":"Family inventory download unavailable.",error.code==="42501"?403:503);
  if(!data||typeof data.too_large!=="boolean"||!Array.isArray(data.rows))return fail("Family inventory download unavailable.",503);
  if(data.too_large)return fail("More than 5,000 edition records match. Narrow the title, owner, format, genre or decade filters and try again. No partial file was created.",413);
  const rows=data.rows as Row[];
  const lines=[["Title","Release year","Owner","Format","Edition","Quantity","Catalog status"].map(cell).join(",")];
  for(const r of rows)lines.push([r.title,r.release_year,r.owner_name,r.format,r.edition,r.quantity,r.kind==="catalog"?"Public catalog":"Private library title"].map(cell).join(","));
  const csv="\ufeff"+lines.join("\r\n")+"\r\n";
  return new Response(csv,{headers:{...privateHeaders,"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="family-movie-library.csv"'}});
}
