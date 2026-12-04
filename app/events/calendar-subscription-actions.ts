"use server";
import {createHash,randomBytes} from "node:crypto";
import {createClient} from "../lib/supabase/server";
import {SITE_ORIGIN} from "../lib/seo";
export type CalendarSubscriptionState={active:boolean;url?:string;message?:string};
export async function manageCalendarSubscription(previous:CalendarSubscriptionState,form:FormData):Promise<CalendarSubscriptionState>{
 const s=await createClient(),{data:{user}}=await s.auth.getUser();
 if(!user||!user.email_confirmed_at)return {active:previous.active,message:"Sign in with a verified account to manage your calendar."};
 const action=String(form.get("operation")??"");
 if(form.get("confirm")!=="yes")return {...previous,message:"Confirm your selection first."};
 if(action==="revoke"){
 const {error}=await s.rpc("omh_revoke_calendar_subscription");
 return error?{...previous,message:"Unable to revoke the subscription."}:{active:false,message:"Calendar link revoked. Remove the old calendar from your calendar app."};
 }
 if(action!=="generate")return {...previous,message:"Invalid selection."};
 const token=randomBytes(32).toString("hex"),hash=createHash("sha256").update(token).digest("hex");
 const {error}=await s.rpc("omh_create_calendar_subscription",{p_hash:hash});
 if(error)return {...previous,message:"Unable to generate a subscription."};
 return {active:true,url:SITE_ORIGIN+"/events/calendar/feed/"+token,message:"Your new private link is ready. Copy it now; generating another link disables this one."};
}
