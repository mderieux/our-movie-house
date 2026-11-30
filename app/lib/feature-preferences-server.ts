import "server-only";
import {cookies} from "next/headers";
import {featureMetadataKey,resolveHiddenFeatures,type HiddenFeatures} from "./feature-preferences";
type PreferenceUser={id:string;user_metadata?:Record<string,unknown>};
export function preferenceCookieName(userId:string){return "omh-features-"+userId;}
export async function getHiddenFeatures(user?:PreferenceUser|null):Promise<HiddenFeatures>{
 if(!user)return [];
 const accountValue=user.user_metadata?.[featureMetadataKey];
 if(Array.isArray(accountValue))return resolveHiddenFeatures(accountValue,[]);
 // Retain the old browser choices until this member first saves account preferences.
 const jar=await cookies();
 return resolveHiddenFeatures(accountValue,(jar.get(preferenceCookieName(user.id))?.value??"").split(","));
}
