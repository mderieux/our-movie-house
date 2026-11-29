import Link from "next/link";
import {requireCatalogAdmin} from "../access";
import {saveSettings} from "./actions";
export default async function Settings({searchParams}:{searchParams:Promise<{saved?:string;error?:string}>}){
 const {supabase:s}=await requireCatalogAdmin();const p=await searchParams;const {data,error}=await s.from("omh_site_settings").select("announcement,announcement_enabled").eq("singleton",true).maybeSingle();
 return <main className="section"><div className="container"><Link className="back-link" href="/admin">← Catalog Management</Link><h1 className="omh-page-title">Website Settings</h1><p>Manage public announcements without deploying new code. Never include private information in an announcement.</p>{p.saved&&<p role="status">Settings saved.</p>}{p.error&&<p role="alert">Settings could not be saved.</p>}{error||!data?<p role="alert">Settings unavailable.</p>:<form className="account-card account-form" action={saveSettings}><label>Announcement<textarea name="announcement" maxLength={300} rows={4} defaultValue={data.announcement??""}/></label><label><input type="checkbox" name="enabled" value="yes" defaultChecked={data.announcement_enabled}/> Display announcement publicly</label><button className="button-primary" type="submit">Save settings</button></form>}<Link href="/admin/featured">Featured film settings →</Link></div></main>;
}
