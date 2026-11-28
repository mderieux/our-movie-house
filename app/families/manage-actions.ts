"use server";
import {createClient} from "../lib/supabase/server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function client(){const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");return s;}
function group(form:FormData){const g=String(form.get("groupId")??"");if(!uuid.test(g))redirect("/families?error=Invalid+group");return g;}
function finish(path:string,error?:boolean){revalidatePath("/families");revalidatePath("/notifications");revalidatePath("/", "layout");redirect(path+(error?"?error=Unable+to+complete+that+request":"?message=Changes+saved"));}
export async function inviteFriends(form:FormData){const g=group(form),s=await client();const ids=[...new Set(form.getAll("friendId").map(String))];if(!ids.length||ids.length>100||ids.some(id=>!uuid.test(id)))finish("/families/"+g,true);let failed=false;for(const f of ids){const {error}=await s.rpc("omh_invite_friend",{g,f});if(error)failed=true;}finish("/families/"+g,failed);}
export async function respondFriendInvite(form:FormData){const i=String(form.get("invitationId")??""),decision=String(form.get("decision")??"");if(!uuid.test(i)||!["accepted","declined","revoked"].includes(decision))finish("/families",true);const s=await client();const {error}=await s.rpc("omh_respond_friend_invite",{i,decision});finish("/families",Boolean(error));}
export async function manageMember(form:FormData){const g=group(form),f=String(form.get("memberId")??""),operation=String(form.get("operation")??"");if(!uuid.test(f)||!["admin","member","remove"].includes(operation))finish("/families/"+g,true);const s=await client();const {error}=await s.rpc("omh_manage_family_member",{g,f,operation});finish("/families/"+g,Boolean(error));}
export async function updateGroup(form:FormData){const g=group(form),n=String(form.get("name")??"").trim(),v=String(form.get("visibility")??""),d=String(form.get("description")??"").trim();if(!n||n.length>80||d.length>1000||!["public","private"].includes(v))finish("/families/"+g,true);const s=await client();const {error}=await s.rpc("omh_update_group",{g,n,v,d,mi:form.has("invite"),ma:form.has("add"),mr:form.has("remove")});finish("/families/"+g,Boolean(error));}
