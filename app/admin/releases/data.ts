import "server-only";
import data from "./release-history.json";
export const categories=["features","improvements","fixes","security","database","tests","deferred"] as const;
export const labels={features:"New features",improvements:"Improvements",fixes:"Bug fixes",security:"Security",database:"Database",tests:"Testing and verification",deferred:"Deferred / known issues"};
export type Category=typeof categories[number];
export const snapshot=data;
export const statusLabels:Record<string,string>={READY:"Build ready",ERROR:"Build failed",CANCELED:"Canceled",BUILDING:"Building",QUEUED:"Queued",INITIALIZING:"Initializing",BLOCKED:"Blocked"};
export function statusLabel(status:string){return statusLabels[status]??status;}
export function draftMarkdown(){const lines=["# "+snapshot.draft.title,"","Planning snapshot — not a confirmed deployment.",""];for(const k of categories){if(snapshot.draft.sections[k].length)lines.push("## "+labels[k],...snapshot.draft.sections[k].map(x=>"- "+x),"");}return lines.join("\n");}

export const releases=data.deployments.map(d=>({...d,detail:data.details.find(x=>x.id===d.id)}));
export function findReleases(q:string,status:string,category:string){
 const term=q.trim().toLowerCase();
 return releases.filter(r=>(!status||r.status===status)&&(!category||categories.includes(category as Category)&&!!r.detail?.sections[category as Category].length)&&(!term||JSON.stringify(r).toLowerCase().includes(term)));
}
export function markdownFor(r:typeof releases[number]){
 const lines=["# "+(r.detail?.title??r.message.split("\n")[0]),"", "- Deployment attempt: "+r.id,"- Created (UTC): "+r.date,"- Build status: "+statusLabel(r.status)+" ("+r.status+")","- Git commit: "+(r.sha??"Unknown"),"","## Recorded commit description",r.message,""];
 if(r.detail)for(const k of categories){if(r.detail.sections[k].length)lines.push("## "+labels[k],...r.detail.sections[k].map(x=>"- "+x),"");}
 else lines.push("Detailed notes were not reconstructed for this attempt; the commit description is the available historical record.");
 return lines.join("\n");
}
