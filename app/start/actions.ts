"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../lib/supabase/server";
import {normalizeWelcome,welcomeKey} from "../lib/welcome";
export async function saveWelcome(form:FormData){
 const s=await createClient();const {data:{user},error:authError}=await s.auth.getUser();
 if(authError||!user)redirect("/login?next=%2Fstart");
 const current=normalizeWelcome(user.user_metadata?.[welcomeKey]);
 const intent=form.get("intent");
 if(intent!=="save"&&intent!=="dismiss"&&intent!=="reset")redirect("/start?error=1");
 const next=intent==="reset"?normalizeWelcome(null):normalizeWelcome({done:intent==="dismiss"&&form.get("fromHome")==="yes"?current.done:form.getAll("done"),dismissed:intent==="dismiss"||current.dismissed});
 const {error}=await s.auth.updateUser({data:{[welcomeKey]:next}});
 if(error)redirect("/start?error=1");
 revalidatePath("/","layout");
 redirect(intent==="dismiss"?"/":"/start?saved=1");
}
