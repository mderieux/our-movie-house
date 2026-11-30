import {NextRequest} from "next/server";
import {createClient} from "../../../lib/supabase/server";
import {csv,detailRows,summaryRows,exportRows,columns} from "../../../lib/collection-portability";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff"};
export async function GET(req:NextRequest){const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)return new Response("Sign in required",{status:401,headers});const type=req.nextUrl.searchParams.get("type")??"summary";if(!["summary","detail","template"].includes(type))return new Response("Unknown download type",{status:400,headers});
 try{const rows=type==="template"?[Array.from(columns)]:type==="detail"?detailRows(await exportRows(s,user.id)):summaryRows(await exportRows(s,user.id));return new Response(csv(rows),{headers:{...headers,"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="our-movie-house-'+type+'.csv"'}});}catch{return new Response("Collection download unavailable",{status:503,headers});}
}
