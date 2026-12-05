import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "../../lib/supabase/server";
import {uuidPattern} from "../../lib/seo";
import {reportMessage} from "./actions";
export const metadata={title:"Report a message",robots:{index:false,follow:false}};
export default async function ReportMessagePage({searchParams}:{searchParams:Promise<{id?:string;kind?:string;error?:string;submitted?:string}>}){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login?next=%2Fmessages");
 const p=await searchParams,id=typeof p.id==="string"&&uuidPattern.test(p.id)?p.id:null,kind=p.kind==="family"?"family":"direct";
 const result=id?(kind==="family"?await s.from("omh_family_messages").select("id,body,sender_id,group_id").eq("id",id).neq("sender_id",user.id).maybeSingle():await s.from("omh_direct_messages").select("id,body,sender_id").eq("id",id).eq("recipient_id",user.id).maybeSingle()):null;
 const message=result?.data;
 return <main className="account-page"><div className="account-shell"><Link href={kind==="family"?"/messages/family":"/messages"} className="back-link">← Back to messages</Link><h1 className="omh-page-title">Report a message</h1>
 {p.submitted==="1"?<p className="account-alert account-success" role="status">Your report has been submitted for review.</p>:!message||result?.error?<p role="alert">This message is unavailable for reporting.</p>:<section className="account-card"><p>Only the selected message, sender information and your report will be available to designated site administrators for moderation. Your other conversations remain private.</p><blockquote style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{message.body}</blockquote>{typeof p.error==="string"&&<p role="alert" className="account-alert account-error">{p.error.slice(0,250)}</p>}
 <form action={reportMessage} className="account-form"><input type="hidden" name="id" value={message.id}/><input type="hidden" name="kind" value={kind}/><label htmlFor="report-reason">Reason</label><select id="report-reason" name="reason" required defaultValue=""><option value="" disabled>Select a reason</option><option value="harassment">Harassment or bullying</option><option value="spam">Spam or scam</option><option value="inappropriate">Inappropriate content</option><option value="other">Other concern</option></select><label htmlFor="report-detail">Additional context (optional)</label><textarea id="report-detail" name="detail" maxLength={500} rows={3}/><label><input type="checkbox" name="confirm" value="yes" required/> I understand that administrators will receive a copy of this message.</label><button type="submit" className="button-primary">Submit report</button></form></section>}
 </div></main>;
}
