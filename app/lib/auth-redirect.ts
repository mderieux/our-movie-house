import {SITE_ORIGIN} from "./seo";

export function safeNextPath(value:string){
 if(!value.startsWith("/")||value.startsWith("//")||/[\\\x00-\x20\x7f]/.test(value))return "/profile";
 try{
  const path=value.split(/[?#]/,1)[0];
  const decoded=decodeURIComponent(path);
  if(decoded.startsWith("//")||/[\\\x00-\x1f\x7f]/.test(decoded))return "/profile";
  const parsed=new URL(value,"https://our-movie-house.invalid");
  if(parsed.origin!=="https://our-movie-house.invalid"||parsed.pathname.startsWith("//")||decodeURIComponent(parsed.pathname).startsWith("//"))return "/profile";
  return parsed.pathname+parsed.search+parsed.hash;
 }catch{return "/profile";}
}

export function trustedAuthOrigin(host:string|null){
 const allowed=new Set([SITE_ORIGIN,"https://ourmoviehouse.com","https://www.ourmoviehouse.com","https://our-movie-house.vercel.app"]);
 if(host&&/^[a-z0-9.-]+$/i.test(host)){
  const candidate="https://"+host.toLowerCase();
  if(allowed.has(candidate))return candidate;
 }
 return SITE_ORIGIN;
}
