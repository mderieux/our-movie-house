"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "../lib/supabase/server";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function changeFollow(f:FormData){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");
 const id=String(f.get("person")??""),action=String(f.get("action")??"");
 const path=f.get("return")==="following"?"/my-movie-house/following":uuid.test(id)?"/people/"+id:"/people";
 if(!uuid.test(id)||!["follow","unfollow"].includes(action))redirect(path+"?follow=error");
 const r=action==="follow"?await s.from("omh_person_follows").upsert({person_id:id},{onConflict:"user_id,person_id",ignoreDuplicates:true}):await s.from("omh_person_follows").delete().eq("user_id",user.id).eq("person_id",id);
 revalidatePath("/people/"+id);revalidatePath("/my-movie-house/following");redirect(path+(r.error?"?follow=error":"?follow=saved"));
}
