"use client";
import {useActionState,useState} from "react";
import {manageCalendarSubscription,type CalendarSubscriptionState} from "./calendar-subscription-actions";
export default function LinkCalendarSubscription({initialActive}:{initialActive:boolean}){
 const [state,action,pending]=useActionState(manageCalendarSubscription,{active:initialActive} as CalendarSubscriptionState);
 const [copied,setCopied]=useState("");
 return <details className="account-card omh-film-next-details" style={{marginBottom:24}}><summary>Subscribe to my movie night calendar</summary>
 <p>Subscribe once to include your hosted and invited movie nights in a calendar app. Changes are refreshed on your calendar provider’s schedule. This is read-only, not two-way synchronization.</p>
 <p className="detail-muted">The feed includes event titles and dates, but not addresses, viewing links, guest lists or comments. Anyone with your private link can read the feed. Only share it with your chosen calendar service.</p>
 <p>{state.active?"A subscription is active.":"No active subscription."}</p>
 {state.message&&<p role="status">{state.message}</p>}
 {state.url&&<div className="account-form"><label htmlFor="calendar-subscription-url">Private subscription URL</label><input id="calendar-subscription-url" readOnly value={state.url} onFocus={e=>e.target.select()}/><button type="button" className="button-secondary" onClick={async()=>{try{await navigator.clipboard.writeText(state.url!);setCopied("Link copied.");}catch{setCopied("Select and copy the link above.");}}}>Copy private link</button>{copied&&<p role="status">{copied}</p>}<p>Google Calendar (web): Other calendars → From URL. Apple Calendar: Add Subscription Calendar. Outlook on the web: Add calendar → Subscribe from web. Paste the private link.</p></div>}
 <form action={action} className="account-form"><label><input type="checkbox" name="confirm" value="yes" required/> {state.active?"I understand generating a new link or revoking it disables the old link.":"I agree to share my event titles and dates with my calendar provider."}</label><div style={{display:"flex",gap:10,flexWrap:"wrap"}}><button name="operation" value="generate" className="button-primary" disabled={pending}>{state.active?"Generate replacement link":"Generate private link"}</button>{state.active&&<button name="operation" value="revoke" className="button-secondary" disabled={pending}>Revoke link</button>}</div></form>
 <p className="detail-muted">Declined events are omitted unless you are hosting or co-hosting. Recent events remain for up to 30 days; cached copies may persist after revocation.</p></details>;
}
