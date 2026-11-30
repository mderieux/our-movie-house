import {createClient} from "../lib/supabase/server";
import {respondDirectFamilyInvitation} from "./actions";
export default async function PendingInvitations({from}:{from:"families"|"notifications"}){
 const s=await createClient();const {data,error}=await s.rpc("omh_pending_family_invites");
 if(error)return <p role="alert">Family invitations could not be loaded. Please refresh.</p>;
 const rows=(data??[]) as {id:string;group_name:string;inviter_name:string;expires_at:string}[];
 if(!rows.length)return null;
 return <section className="account-card omh-family-pending"><h2>Pending family invitations</h2>{rows.map(r=><article key={r.id} className="omh-list-row"><div><strong>{r.group_name}</strong><p>Invited by {r.inviter_name} · Expires {r.expires_at.slice(0,10)}</p></div><form action={respondDirectFamilyInvitation} className="omh-admin-actions"><input type="hidden" name="invite" value={r.id}/><input type="hidden" name="from" value={from}/><button type="submit" name="response" value="accept" className="button-primary">Accept</button><button type="submit" name="response" value="decline" className="button-secondary">Decline</button></form></article>)}</section>;
}
