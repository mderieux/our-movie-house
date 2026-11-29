import Link from "next/link";
import {requireCatalogAdmin} from "../access";
import ImportForm from "./import-form";
export default async function AdminImport(){
 const {supabase}=await requireCatalogAdmin();const existing:{title:string;release_year:number|null}[]=[];let failed=false;
 for(let offset=0;;offset+=500){const {data,error}=await supabase.from("movies").select("title,release_year").order("id").range(offset,offset+499);if(error){failed=true;break;}existing.push(...(data??[]));if((data??[]).length<500)break;}
 return <main className="section"><div className="container"><Link href="/admin" className="back-link">← Catalog Management</Link><h1 className="omh-page-title">CSV Import Center</h1><p className="account-intro">Import up to 200 new movies per batch. Preview and confirm first. Existing movies and curated information are never overwritten.</p><p>Required headers: title, release_year, runtime_minutes, genre_1, genre_2. Runtime and genres may be blank. Save your spreadsheet as UTF-8 CSV.</p>{failed?<p role="alert">Could not check the existing catalog. Imports disabled.</p>:<ImportForm existing={existing}/>}</div></main>;
}
