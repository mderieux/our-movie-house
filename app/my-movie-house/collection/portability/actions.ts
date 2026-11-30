"use server";
import {createClient} from "../../../lib/supabase/server";
import {parseCollectionCsv,type ImportResult} from "../../../lib/collection-csv";
import {revalidatePath} from "next/cache";
export async function processCollectionImport(csv:string,commit:boolean):Promise<{rows:ImportResult[];error?:string}>{
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)return {rows:[],error:"Sign in to import a collection."};
 if(typeof csv!=="string"||typeof commit!=="boolean")return {rows:[],error:"Invalid import."};
 let rows;try{rows=parseCollectionCsv(csv);}catch(e){return {rows:[],error:e instanceof Error?e.message:"Invalid CSV."};}
 const r=await s.rpc("omh_import_collection",{p_rows:rows,p_commit:commit});
 if(r.error||!Array.isArray(r.data))return {rows:[],error:"Import could not be processed. Check the file or use a smaller batch."};
 if(commit){revalidatePath("/my-movie-house/collection");revalidatePath("/my-movie-house");}
 return {rows:r.data as ImportResult[]};
}
