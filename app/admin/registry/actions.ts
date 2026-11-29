"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../access";
import {registryEntries,registryMatch} from "../../lib/registry";
import {uuidPattern} from "../../lib/seo";
export async function verifyRegistry(f:FormData){
 const {supabase}=await requireCatalogAdmin();const id=String(f.get("id")??""),manual=f.get("mode")==="manual",year=Number(f.get("year"));
 const back="/admin/registry?"+new URLSearchParams({id});
 if(!uuidPattern.test(id)||f.get("confirm")!=="yes"||!Number.isInteger(year)||year<1989||year>new Date().getFullYear())redirect("/admin/registry?error=1");
 const {data,error}=await supabase.from("movies").select("id,title,release_year").eq("id",id).maybeSingle();
 if(error||!data?.release_year)redirect(back+"&error=1");
 if(!manual){let match;try{match=registryMatch(await registryEntries(),data.title,data.release_year);}catch{redirect(back+"&error=1");}if(!match||match.inductionYear!==year)redirect(back+"&error=1");}
 const r=await supabase.rpc("omh_admin_verify_registry",{p_movie:id,p_release_year:data.release_year,p_induction_year:year,p_manual:manual});
 revalidatePath("/awards");revalidatePath("/movies/"+id);redirect(back+(r.error?"&error=1":"&saved=1"));
}
