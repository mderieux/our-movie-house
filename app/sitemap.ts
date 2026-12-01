import type {MetadataRoute} from "next";
import {supabase} from "./lib/supabase";
import {SITE_ORIGIN} from "./lib/seo";
import {policyConfig,policyLinks} from "./lib/policies";
export const dynamic="force-dynamic";
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const paths=["/","/movies","/timeline","/rankings","/rankings/people","/people","/awards","/education","/about","/image-credits","/community","/polls","/movie-of-the-month","/collections","/compare","/random"];
 if(policyConfig().published)paths.push(...policyLinks.map(([slug])=>"/policies/"+slug));
 const entries:MetadataRoute.Sitemap=paths.map(path=>({url:SITE_ORIGIN+path}));
 for(const table of ["movies","people","omh_editorial_collections"] as const){
  for(let offset=0;;offset+=500){
   let q=supabase.from(table).select("id").order("id");if(table==="omh_editorial_collections")q=q.eq("published",true);
   const {data,error}=await q.range(offset,offset+499);if(error)throw Error("Unable to generate complete public sitemap");
   const prefix=table==="movies"?"/movies/":table==="people"?"/people/":"/collections/";
   for(const row of data??[])entries.push({url:SITE_ORIGIN+prefix+row.id});
   if((data??[]).length<500)break;
  }
 }
 return entries;
}
