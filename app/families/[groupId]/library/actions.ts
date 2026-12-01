"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";
import { uuidPattern } from "../../../lib/ownership";

export async function changeFamilyLibrarySharing(form: FormData) {
  const group=String(form.get("group")??"");
  if(!uuidPattern.test(group)) redirect("/families");
  const path="/families/"+group+"/library";
  const choice=form.get("enabled");
  if((choice!=="yes"&&choice!=="no")||(choice==="yes"&&form.get("confirm")!=="yes")) redirect(path+"?result=invalid");
  const s=await createClient();
  const {data:{user}}=await s.auth.getUser();
  if(!user) redirect("/login?next="+encodeURIComponent(path));
  // The database derives the member identity from auth.uid(), never from a form field.
  const {data,error}=await s.rpc("omh_family_library_sharing",{p_group:group,p_enabled:choice==="yes"});
  if(error||data!==(choice==="yes")) redirect(path+"?result=error");
  revalidatePath(path);
  redirect(path+"?result=saved");
}
