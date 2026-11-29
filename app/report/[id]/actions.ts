"use server";
import {redirect} from "next/navigation";
import {createClient} from "../../lib/supabase/server";
export async function submitReport(f:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");
 const movie_id=String(f.get("movie")??""),category=String(f.get("category")??""),description=String(f.get("description")??"").trim();
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(movie_id))redirect("/");
 const path="/report/"+movie_id;
 if(!["Incorrect information","Image concern","Inappropriate content","Other"].includes(category)||description.length<10||description.length>1000)redirect(path+"?error=1");
 const {error}=await s.from("omh_catalog_reports").insert({movie_id,category,description});redirect(path+(error?"?error=1":"?saved=1"));
}
