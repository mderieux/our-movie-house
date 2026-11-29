import type {Metadata} from "next";
const fallback="https://our-movie-house.vercel.app";
function siteOrigin(){try{const u=new URL(process.env.SITE_URL??fallback);if(u.protocol==="https:"&&!u.username&&!u.password&&u.pathname==="/"&&!u.search&&!u.hash)return u.origin;}catch{}return fallback;}
export const SITE_ORIGIN=siteOrigin();
export const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function cleanDescription(value:string|null|undefined,fallbackText:string){const text=(value??"").replace(/\s+/g," ").trim()||fallbackText;return text.length<=160?text:text.slice(0,157).replace(/\s+\S*$/,"").trimEnd()+"…";}
export function imageUrl(value:string|null|undefined){try{const u=new URL(value??"");return u.protocol==="https:"&&!u.username&&!u.password?u.href:undefined;}catch{return undefined;}}
export function publicMetadata(title:string,description:string,path:string,image?:string):Metadata{
 const url=SITE_ORIGIN+path;
 return {title,description,alternates:{canonical:url},openGraph:{type:"website",siteName:"Our Movie House",title,description,url,...(image?{images:[{url:image,alt:title}]}:{})},twitter:{card:image?"summary_large_image":"summary",title,description,...(image?{images:[image]}:{})}};
}
export function jsonLd(data:Record<string,unknown>){return JSON.stringify(data).replace(/</g,"\\u003c");}
