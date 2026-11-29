"use server";
import {revalidatePath} from "next/cache";
import {requireCatalogAdmin} from "../access";
import {parseMovieCsv} from "./csv";
export async function importMovies(_previous:{message:string;ok:boolean},form:FormData){
 const {supabase}=await requireCatalogAdmin();
 if(form.get("confirm")!=="yes")return {message:"Confirm that you reviewed the preview.",ok:false};
 const csv=form.get("csv");if(typeof csv!=="string")return {message:"No CSV supplied.",ok:false};
 const parsed=parseMovieCsv(csv);if(parsed.errors.length)return {message:parsed.errors[0],ok:false};
 const {error}=await supabase.rpc("omh_admin_import_movies",{p_rows:parsed.rows});
 if(error)return {message:"Import rejected. No records added. Check duplicate titles, validation or database setup.",ok:false};
 revalidatePath("/");revalidatePath("/admin");revalidatePath("/rankings");
 return {message:"Imported "+parsed.rows.length+" new movies. No existing records overwritten.",ok:true};
}
