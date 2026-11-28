"use server";
import {headers,cookies} from "next/headers";
import {redirect} from "next/navigation";
import {createClient} from "../lib/supabase/server";
export async function requestPasswordReset(formData:FormData){
 const email=String(formData.get("email")??"").trim();
 if(email.length>254||!/^\S+@\S+\.\S+$/.test(email))redirect("/forgot-password?invalid=1");
 const h=await headers();
 const host=h.get("x-forwarded-host")??h.get("host");
 const allowed=["ourmoviehouse.com","www.ourmoviehouse.com","our-movie-house.vercel.app"];
 const origin="https://"+(host&&allowed.includes(host)?host:"our-movie-house.vercel.app");
 const jar=await cookies();
 jar.delete("omh-recovery-user");
 const s=await createClient();
 const {error}=await s.auth.resetPasswordForEmail(email,{redirectTo:origin+"/auth/callback?next=%2Freset-password"});
 if(error) console.error("Password recovery request failed",error.code??error.status);
 redirect("/forgot-password?sent=1");
}
