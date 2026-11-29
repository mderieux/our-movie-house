import Link from "next/link";
import {notFound} from "next/navigation";
import {requireCatalogAdmin} from "../../access";
import {savePerson} from "../../catalog-actions";
export default async function EditPerson({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{saved?:string;error?:string}>}){
 const {supabase:s}=await requireCatalogAdmin();const {id}=await params;const p=await searchParams;let person:Record<string,unknown>={};
 if(id!=="new"){if(!/^[0-9a-f-]{36}$/i.test(id))notFound();const r=await s.from("people").select("*").eq("id",id).maybeSingle();if(r.error||!r.data)notFound();person=r.data;}
 return <main className="section"><div className="container"><Link href="/admin/people" className="back-link">← Manage People</Link><h1 className="omh-page-title">{id==="new"?"Add a Person":"Edit "+String(person.name)}</h1>{p.saved&&<p role="status">Person saved.</p>}{p.error&&<p role="alert">Unable to save. Check dates, years and HTTPS photo URL.</p>}<form action={savePerson} className="account-card account-form"><input type="hidden" name="id" value={id==="new"?"":id}/>{[["name","Full name","text"],["birth_year","Birth year","number"],["death_year","Death year","number"],["birth_date","Birth date","date"],["death_date","Death date","date"],["photo_url","Photo URL","url"]].map(([key,label,type])=><label key={key}>{label}<input name={key} type={type} required={key==="name"} defaultValue={String(person[key]??"")}/></label>)}<label>Biography<textarea name="biography" rows={12} maxLength={24000} defaultValue={String(person.biography??"")}/></label><button className="button-primary" type="submit">Save person</button></form></div></main>;
}
