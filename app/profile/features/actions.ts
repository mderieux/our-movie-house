"use server";
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../../lib/supabase/server";
import {featureMetadataKey,normalizeHidden} from "../../lib/feature-preferences";
import {preferenceCookieName} from "../../lib/feature-preferences-server";
export async function saveFeatures(form:FormData){
 const s=await createClient();const {data:{user},error:authError}=await s.auth.getUser();
 if(authError||!user)redirect("/login?next=%2Fprofile%2Ffeatures");
 const hidden=form.get("reset")==="yes"?[]:normalizeHidden(form.getAll("hidden"));
 const {error}=await s.auth.updateUser({data:{[featureMetadataKey]:hidden}});
 if(error)redirect("/profile/features?error=save");
 const jar=await cookies();jar.delete(preferenceCookieName(user.id));
 revalidatePath("/","layout");redirect("/profile/features?saved=1");
}
