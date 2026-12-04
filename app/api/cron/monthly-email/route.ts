import {sendMonthlyEmails,monthlyEmailConfigured} from "../../../lib/monthly-email";
import {sendDirectEmails,directEmailConfigured} from "../../../lib/direct-email";
import {sendExternalEmails,externalEmailConfigured} from "../../../lib/external-email";
import {guestAdmin} from "../../../lib/external-guest";
import {sendGroupEmails} from "../../../lib/group-email";
import {sendSampleEmails} from "../../../lib/sample-email";
export const dynamic="force-dynamic";
export const maxDuration=60;
export async function GET(request:Request){
 const secret=process.env.CRON_SECRET;
 if(!secret||request.headers.get("authorization")!=="Bearer "+secret)return new Response("Unauthorized",{status:401});
 if(!monthlyEmailConfigured()&&!directEmailConfigured()&&!externalEmailConfigured())return Response.json({configured:false});
 const admin=guestAdmin();
 const reminders=admin?await admin.rpc("omh_queue_movie_night_reminders"):null;
 const [monthly,direct,external,group,samples]=await Promise.allSettled([sendMonthlyEmails(),sendDirectEmails(),sendExternalEmails(),sendGroupEmails(),sendSampleEmails()]);
 const failed=samples.status==="rejected"||(samples.status==="fulfilled"&&samples.value.failed>0)||group.status==="rejected"||(group.status==="fulfilled"&&group.value.failed>0)||Boolean(reminders?.error)||external.status==="rejected"||(external.status==="fulfilled"&&external.value.failed>0)||monthly.status==="rejected"||direct.status==="rejected"||(monthly.status==="fulfilled"&&monthly.value.failed>0)||(direct.status==="fulfilled"&&direct.value.failed>0);
 return Response.json({samples:samples.status==="fulfilled"?samples.value:{failed:true},group:group.status==="fulfilled"?group.value:{failed:true},reminders:reminders?.error?{failed:true}:{queued:reminders?.data??0},external:external.status==="fulfilled"?external.value:{failed:true},monthly:monthly.status==="fulfilled"?monthly.value:{failed:true},direct:direct.status==="fulfilled"?direct.value:{failed:true}},{status:failed?503:200});
}
