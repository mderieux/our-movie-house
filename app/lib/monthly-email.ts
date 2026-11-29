import "server-only";
import {createClient} from "@supabase/supabase-js";
import {SITE_ORIGIN} from "./seo";
type Job={id:string;user_id:string;ballot_id:string;phase:"nominations"|"voting"|"closed";month:string;attempts:number};
const messages={nominations:["Nominations are open","Nominate a film for Movie of the Month."],voting:["Voting is open","Cast your vote for Movie of the Month."],closed:["Voting has ended","See the final Movie of the Month results."]} as const;
export function monthlyEmailConfigured(){return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY&&process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.RESEND_API_KEY);}
export async function sendMonthlyEmails(){
 if(!monthlyEmailConfigured())return {configured:false,sent:0,failed:0};
 const s=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,{auth:{autoRefreshToken:false,persistSession:false}});
 const {data,error}=await s.rpc("omh_claim_monthly_emails",{p_limit:20});
 if(error)return {configured:true,sent:0,failed:1};
 let sent=0,failed=0;
 for(let offset=0;offset<(data??[]).length;offset+=4){
  await Promise.all(((data??[]) as Job[]).slice(offset,offset+4).map(async job=>{
   const finish=async(state:"sent"|"skipped")=>{const {error}=await s.from("omh_monthly_email_outbox").update({state,lease_until:null,...(state==="sent"?{sent_at:new Date().toISOString()}:{})}).eq("id",job.id).eq("state","pending");if(error)throw Error("Outbox update failed");};
   try{
    const [pref,ballot,account]=await Promise.all([s.from("member_email_preferences").select("monthly_ballot_email").eq("user_id",job.user_id).maybeSingle(),s.from("omh_monthly_ballots").select("phase").eq("id",job.ballot_id).maybeSingle(),s.auth.admin.getUserById(job.user_id)]);
    if(pref.error||ballot.error||account.error)throw Error("Recipient lookup unavailable");
    const user=account.data.user;
    if(!pref.data?.monthly_ballot_email||ballot.data?.phase!==job.phase||!user?.email||!user.email_confirmed_at){await finish("skipped");return;}
    const [title,body]=messages[job.phase];
    const origin=new URL(SITE_ORIGIN).origin;
    const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"omh-monthly-"+job.id},body:JSON.stringify({from:process.env.MONTHLY_EMAIL_FROM||"Our Movie House <no-reply@auth.ourmoviehouse.com>",to:[user.email],subject:"Our Movie House — "+title+" ("+job.month.slice(0,7)+")",text:body+"\n\n"+origin+"/movie-of-the-month?ballot="+job.ballot_id+"\n\nManage your email preferences: "+origin+"/notifications"}),signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error("Mail provider rejected request");
    await finish("sent");sent++;
   }catch{
    failed++;
    await s.from("omh_monthly_email_outbox").update({lease_until:null,next_attempt_at:new Date(Date.now()+15*60*1000).toISOString()}).eq("id",job.id).eq("state","pending");
   }
  }));
 }
 return {configured:true,sent,failed};
}
