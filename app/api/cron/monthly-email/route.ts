import {sendMonthlyEmails,monthlyEmailConfigured} from "../../../lib/monthly-email";
import {sendDirectEmails,directEmailConfigured} from "../../../lib/direct-email";
import {sendExternalEmails,externalEmailConfigured} from "../../../lib/external-email";
export const dynamic="force-dynamic";
export const maxDuration=60;
export async function GET(request:Request){
 const secret=process.env.CRON_SECRET;
 if(!secret||request.headers.get("authorization")!=="Bearer "+secret)return new Response("Unauthorized",{status:401});
 if(!monthlyEmailConfigured()&&!directEmailConfigured()&&!externalEmailConfigured())return Response.json({configured:false});
 const [monthly,direct,external]=await Promise.allSettled([sendMonthlyEmails(),sendDirectEmails(),sendExternalEmails()]);
 const failed=external.status==="rejected"||(external.status==="fulfilled"&&external.value.failed>0)||monthly.status==="rejected"||direct.status==="rejected"||(monthly.status==="fulfilled"&&monthly.value.failed>0)||(direct.status==="fulfilled"&&direct.value.failed>0);
 return Response.json({external:external.status==="fulfilled"?external.value:{failed:true},monthly:monthly.status==="fulfilled"?monthly.value:{failed:true},direct:direct.status==="fulfilled"?direct.value:{failed:true}},{status:failed?503:200});
}
