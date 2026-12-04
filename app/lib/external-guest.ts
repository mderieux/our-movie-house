import "server-only";
import {createHash} from "node:crypto";
import {createClient} from "@supabase/supabase-js";
export function guestAdmin(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)return null;
 return createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}});
}
export async function resolveGuest(token:string){
 if(!/^[a-f0-9]{64}$/.test(token))return null;
 const s=guestAdmin();if(!s)return null;
 const hash=createHash("sha256").update(token).digest("hex");
 const {data:credential,error}=await s.from("omh_external_guest_credentials").select("guest_id,expires_at").eq("token_hash",hash).maybeSingle();
 if(error||!credential||Date.parse(credential.expires_at)<=Date.now())return null;
 const {data:guest,error:guestError}=await s.from("omh_external_movie_night_guests").select("id,event_id,email,response,message,revoked_at").eq("id",credential.guest_id).maybeSingle();
 if(guestError||!guest||guest.revoked_at)return null;
 const {data:event,error:eventError}=await s.from("movie_nights").select("id,title,starts_at,location,notes,cancelled,movie_id,host_id,discussion_questions,biblical_perspective").eq("id",guest.event_id).maybeSingle();
 if(eventError||!event)return null;
 return {s,guest,event};
}
