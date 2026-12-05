import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "../../../lib/supabase/server";
import LibraryNavigation from "../../../components/library-navigation";

export const dynamic="force-dynamic";
export const metadata={title:"Family Libraries",robots:{index:false,follow:false}};
type Group={id:string;name:string;visibility:string};
export default async function FamilyLibraries(){
 const s=await createClient();
 const {data:{user}}=await s.auth.getUser();
 if(!user)redirect("/login?next="+encodeURIComponent("/my-movie-house/collection/family"));
 const groups:Group[]=[];
 let failed=false;
 for(let offset=0;;offset+=500){
  const {data,error}=await s.from("family_group_members").select("group_id,family_group:family_groups!family_group_members_group_id_fkey(id,name,visibility)").eq("user_id",user.id).order("group_id").range(offset,offset+499);
  if(error){failed=true;break;}
  for(const row of data??[]){
   const g=Array.isArray(row.family_group)?row.family_group[0]:row.family_group;
   if(g&&typeof g.id==="string"&&typeof g.name==="string")groups.push({id:g.id,name:g.name,visibility:g.visibility??""});
  }
  if((data??[]).length<500)break;
 }
 groups.sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
 return <main className="section omh-ownership-page"><div className="container">
  <Link href="/my-movie-house" className="back-link">← My Movie House</Link>
  <div className="eyebrow">My Movie Library</div><h1 className="omh-page-title">Family Libraries</h1>
  <p className="account-intro">Browse the inventories shared with each of your family groups. Choose a group to see its shared movies, owners, editions and formats, or manage your own sharing settings.</p>
  <LibraryNavigation current="family"/>
  <section className="omh-dashboard-section"><h2>Choose a family library</h2>
   {failed?<p role="alert">Unable to load your family libraries. Please refresh to try again.</p>:groups.length?<div className="omh-home-card-grid">{groups.map(g=><Link key={g.id} href={"/families/"+g.id+"/library"} className="omh-home-action"><span aria-hidden="true">▤</span><div><strong>{g.name}</strong><small>View shared inventory and sharing settings →</small></div></Link>)}</div>:<p>You are not currently a member of a family group. <Link href="/families">Create or join a family group →</Link></p>}
   <p className="detail-muted">Only current group memberships are shown. Libraries remain separate, and only inventories explicitly shared with the selected group are accessible.</p>
   <Link href="/families">Manage my family groups →</Link>
  </section>
 </div></main>;
}
