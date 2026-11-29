import { createClient } from "./supabase/server";
export type Award = {id:string;movie_id:string;category:string;result:string;recipient:string|null;organization:string;event_name:string;event_year:number};
export const awardOrganization=(name:string)=>(({AMPAS:"Academy Awards",HFPA:"Golden Globes",BAFTA:"BAFTA"} as Record<string,string>)[name]??name);
export async function loadAwards(movieId?:string):Promise<{awards:Award[];failed:boolean}>{
 const s=await createClient();const awards:Award[]=[];
 for(let offset=0;;offset+=500){
 let q=s.from("movie_awards").select("id,movie_id,category,result,recipient,event:award_events(organization,event_name,event_year)").order("id");
 if(movieId)q=q.eq("movie_id",movieId);
 const {data,error}=await q.range(offset,offset+499);
 if(error)return {awards:[],failed:true};
 for(const a of data??[]){const e=Array.isArray(a.event)?a.event[0]:a.event;if(e)awards.push({id:a.id,movie_id:a.movie_id,category:a.category,result:a.result,recipient:a.recipient,organization:e.organization,event_name:e.event_name,event_year:e.event_year});}
 if(!data||data.length<500)break;
 }
 return {awards:awards.sort((a,b)=>a.event_year-b.event_year||a.organization.localeCompare(b.organization)||Number(b.result==="Won")-Number(a.result==="Won")||a.category.localeCompare(b.category)),failed:false};
}
