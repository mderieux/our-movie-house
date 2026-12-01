"use server";
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../lib/supabase/server";
export async function resetPassword(formData:FormData){
 const s=await createClient();const jar=await cookies();const {data:{user}}=await s.auth.getUser();
 if(!user||jar.get("omh-recovery-user")?.value!==user.id)redirect("/forgot-password?invalid=link");
 const password=String(formData.get("password")??"");const confirm=String(formData.get("confirm")??"");
 if(password.length<8||password.length>128||password!==confirm)redirect("/reset-password?invalid=1");
 const {error}=await s.auth.updateUser({password});
 if(error)redirect("/reset-password?failed=1");
 jar.delete("omh-recovery-user");
 const {error:logoutError}=await s.auth.signOut({scope:"global"});
 revalidatePath("/","layout");
 if(logoutError)redirect("/profile?message=Password+updated.+Please+sign+out+and+sign+in+again.");
 redirect("/login?message=Password+updated.+Please+sign+in+with+your+new+password.");
}
