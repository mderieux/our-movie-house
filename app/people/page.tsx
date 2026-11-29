import {publicMetadata} from "../lib/seo";
export const metadata=publicMetadata("People of Cinema","Discover the actors, actresses and filmmakers behind our movie collection.","/people");
import Link from "next/link";
import { createClient } from "../lib/supabase/server";

type Person = {id:string;person_id:string;name:string;birth_year:number|null;death_year:number|null;photo_url:string|null};
export default async function PeoplePage({searchParams}:{searchParams:Promise<{q?:string;role?:string;page?:string}>}) {
  const query=await searchParams;
  const q=typeof query.q==="string"?query.q.trim().slice(0,80):"";
  const role=typeof query.role==="string"?query.role:"all";
  const page=Math.max(1,Math.min(100000,Math.floor(Number(query.page)||1)));
  const supabase=await createClient();
  const roles=new Map<string,Set<string>>();
  const films=new Map<string,Set<string>>();
  let failed=false;
  for(let offset=0;;offset+=500){
    const {data,error}=await supabase.from("movie_cast").select("id,person_id,movie_id,credit_type").order("id").range(offset,offset+499);
    if(error){failed=true;break;}
    for(const r of data??[]){
      const type=String(r.credit_type??"").trim();
      if(type){const set=roles.get(r.person_id)??new Set<string>();set.add(type==="Lead Actor"?"Actor":type);roles.set(r.person_id,set);}
      const set=films.get(r.person_id)??new Set<string>();set.add(r.movie_id);films.set(r.person_id,set);
    }
    if(!data||data.length<500)break;
  }
  const options=[...new Set([...roles.values()].flatMap(r=>[...r]))].sort();
  const people:Person[]=[];
  for(let offset=0;!failed;offset+=500){
    const {data,error}=await supabase.from("people").select("id,person_id,name,birth_year,death_year,photo_url").order("name").order("id").range(offset,offset+499);
    if(error){failed=true;break;}
    people.push(...((data??[]) as Person[]));
    if(!data||data.length<500)break;
  }
  const filtered=people.filter(p=>(!q||p.name.toLowerCase().includes(q.toLowerCase()))&&(role==="all"||roles.get(p.person_id)?.has(role)));
  const size=48;
  const pages=Math.max(1,Math.ceil(filtered.length/size));
  const current=Math.min(page,pages);
  const href=(n:number)=>"/people?"+new URLSearchParams({q,role,page:String(n)}).toString();
  return <main className="account-page omh-directory"><div className="account-shell">
    <Link href="/" className="back-link">← Back to Our Movie House</Link>
    <div className="eyebrow">Behind the magic</div><h1 className="omh-page-title">People of Cinema</h1>
    <p className="account-intro">Discover the actors, actresses, directors and filmmakers behind the movies in our collection.</p>
    <p><Link className="button-secondary" href="/rankings/people">Actor &amp; Director Rankings →</Link></p><div className="omh-link-grid omh-directory-links">{[["Everyone","all"],["Actors","Actor"],["Actresses","Actress"],["Directors","Director"]].map(([label,value])=><Link key={value} href={"/people?"+new URLSearchParams({q,role:value}).toString()} aria-current={role===value?"page":undefined}>{label} →</Link>)}</div>
    <section className="account-card" style={{marginBottom:24}}>
      <form action="/people" method="get" className="account-form">
        <label htmlFor="personSearch">Search by name</label><input id="personSearch" name="q" type="search" defaultValue={q} placeholder="Find a performer or filmmaker..." maxLength={80}/>
        <label htmlFor="personRole">Credit type</label><select id="personRole" name="role" defaultValue={role}><option value="all">All People</option>{options.map(r=><option key={r} value={r}>{r}</option>)}</select>
        <div style={{display:"flex",gap:12,flexWrap:"wrap"}}><button className="button-primary" type="submit">Search People</button><Link href="/people" className="button-secondary">Clear Filters</Link></div>
      </form>
    </section>
    {failed?<p role="alert">Unable to load the People directory. Please refresh.</p>:<>
      <p className="collection-count" style={{marginBottom:16}}>{filtered.length} people found</p>
      {!filtered.length?<p>No matching people found.</p>:<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(145px,1fr))",gap:18}}>
        {filtered.slice((current-1)*size,current*size).map(p=><Link key={p.id} href={"/people/"+p.id} className="movie-card">
          <div style={{aspectRatio:"3 / 4",overflow:"hidden",background:"var(--background)",display:"flex",alignItems:"center",justifyContent:"center"}}>
            {p.photo_url?<img className="omh-person-photo" data-person-id={p.id} src={p.photo_url} alt={p.name} loading="lazy" style={{width:"100%",height:"100%",objectFit:"cover"}}/>:<span style={{fontSize:48,color:"var(--burgundy)"}}>{p.name.slice(0,1)}</span>}
          </div><div className="movie-card-content"><h3>{p.name}</h3><p>{p.birth_year??""}{p.death_year?"–"+p.death_year:""}</p><p>{[...(roles.get(p.person_id)??[])].join(" · ")||"Film contributor"}</p><p>{films.get(p.person_id)?.size??0} films in collection</p></div>
        </Link>)}
      </div>}
      {pages>1&&<nav aria-label="People directory pages" style={{display:"flex",justifyContent:"center",alignItems:"center",gap:16,marginTop:28}}>{current>1&&<Link className="button-secondary" href={href(current-1)}>Previous</Link>}<span>Page {current} of {pages}</span>{current<pages&&<Link className="button-secondary" href={href(current+1)}>Next</Link>}</nav>}
    </>}
  </div></main>;
}
