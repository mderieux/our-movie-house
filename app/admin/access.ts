import {redirect,notFound} from "next/navigation";
import {createClient} from "../lib/supabase/server";

export async function requireCatalogAdmin(){
 const supabase=await createClient();
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)redirect("/login");
 const {data,error}=await supabase.from("omh_catalog_admins").select("user_id").eq("user_id",user.id).maybeSingle();
 if(error||!data)notFound();
 return {supabase,user};
}
