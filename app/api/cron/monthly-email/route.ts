import {sendMonthlyEmails,monthlyEmailConfigured} from "../../../lib/monthly-email";
export const dynamic="force-dynamic";
export const maxDuration=60;
export async function GET(request:Request){
 if(!monthlyEmailConfigured())return Response.json({configured:false});
 const secret=process.env.CRON_SECRET;
 if(!secret||request.headers.get("authorization")!=="Bearer "+secret)return new Response("Unauthorized",{status:401});
 const result=await sendMonthlyEmails();
 return Response.json(result,{status:result.failed?503:200});
}
