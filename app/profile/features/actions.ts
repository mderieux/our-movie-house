"use server";
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../../lib/supabase/server";
import {normalizeHidden} from "../../lib/feature-preferences";
import {preferenceCookieName} from "../../lib/feature-preferences-server";
export async function saveFeatures(form:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();
 if(!user)redirect("/login?next=%2Fprofile%2Ffeatures");
 const hidden=form.get("reset")==="yes"?[]:normalizeHidden(form.getAll("hidden"));
 const jar=await cookies();jar.set(preferenceCookieName(user.id),hidden.join(","),{path:"/",httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",maxAge:60*60*24*365});
 revalidatePath("/","layout");redirect("/profile/features?saved=1");
}
