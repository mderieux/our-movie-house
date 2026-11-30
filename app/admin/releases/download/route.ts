import {requireCatalogAdmin} from "../../access";
import {findReleases,markdownFor,releases,snapshot,draftMarkdown} from "../data";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 await requireCatalogAdmin();
 const p=new URL(request.url).searchParams,id=p.get("id");
 const draft=p.get("draft")==="1";
 const rows=id?releases.filter(r=>r.id===id):findReleases((p.get("q")??"").slice(0,150),p.get("status")??"",p.get("category")??"");
 if(id&&!rows.length)return new Response("Not found",{status:404,headers:{"Cache-Control":"private, no-store"}});
 return new Response(draft?draftMarkdown():["# Our Movie House release archive",snapshot.coverage,...(!id&&!p.get("q")&&!p.get("status")&&!p.get("category")?snapshot.dataUpdates.map(x=>["## "+x.title,x.date+" — "+x.status,x.description].join("\n")):[]),...rows.map(markdownFor)].join("\n\n---\n\n"),{headers:{"Content-Type":"text/markdown; charset=utf-8","Content-Disposition":'attachment; filename="our-movie-house-release-notes.md"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, nofollow"}});
}
