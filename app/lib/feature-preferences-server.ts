import "server-only";
import {cookies} from "next/headers";
import {normalizeHidden,type HiddenFeatures} from "./feature-preferences";
export function preferenceCookieName(userId:string){return "omh-features-"+userId;}
export async function getHiddenFeatures(userId?:string):Promise<HiddenFeatures>{
 if(!userId)return [];
 const jar=await cookies();
 return normalizeHidden((jar.get(preferenceCookieName(userId))?.value??"").split(","));
}
