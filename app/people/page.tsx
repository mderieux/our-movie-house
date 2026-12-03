import CatalogImage from "../components/catalog-image";
import {publicMetadata} from "../lib/seo";
export const metadata=publicMetadata("People of Cinema","Discover the actors, actresses and filmmakers behind our movie collection.","/people");
import Link from "next/link";
import {comparePeople,surnameInitial} from "../lib/people-sort";
import { createClient } from "../lib/supabase/server";

type Person = {id:string;person_id:string;name:string;birth_year:number|null;death_year:number|null;photo_url:string|null};
export default async function PeoplePage({searchParams}:{searchParams:Promise<{q?:string;role?:string;page?:string;letter?:string}>}) {
  const query=await searchParams;
  const q=typeof query.q==="string"?query.q.trim().slice(0,80):"";
  const role=typeof query.role==="string"?query.role:"all";
  const letter=typeof query.letter==="string"&&/^[A-Z#]$/.test(query.letter)?query.letter:"all";
  const supabase=await createClient();
  const roles=new Map<string,Set<string>>();
  const films=new Map<string,Set<string>>();
  async function loadCredits(){
    for(let offset=0;;offset+=500){
      const {data,error}=await supabase.from("movie_cast").select("id,person_id,movie_id,credit_type").order("id").range(offset,offset+499);
      if(error)return false;
      for(const r of data??[]){
        const type=String(r.credit_type??"").trim();
        if(type){const set=roles.get(r.person_id)??new Set<string>();set.add(type==="Lead Actor"?"Actor":type);roles.set(r.person_id,set);}
        const set=films.get(r.person_id)??new Set<string>();set.add(r.movie_id);films.set(r.person_id,set);
      }
      if(!data||data.length<500)return true;
    }
  }
  const people:Person[]=[];
  async function loadPeople(){
    for(let offset=0;;offset+=500){
      const {data,error}=await supabase.from("people").select("id,person_id,name,birth_year,death_year,photo_url").order("name").order("id").range(offset,offset+499);
      if(error)return false;
      people.push(...((data??[]) as Person[]));
      if(!data||data.length<500)return true;
    }
  }
  const [creditsOk,peopleOk]=await Promise.all([loadCredits(),loadPeople()]);
  const failed=!creditsOk||!peopleOk;
  const options=[...new Set([...roles.values()].flatMap(r=>[...r]))].sort();
  const matches=people.filter(p=>(!q||p.name.toLowerCase().includes(q.toLowerCase()))&&(role==="all"||roles.get(p.person_id)?.has(role))).sort(comparePeople);
  const letters=[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ","#"];
  const groups=letters.map(initial=>({initial,people:matches.filter(p=>surnameInitial(p.name)===initial)}));
  const visibleGroups=groups.filter(g=>g.people.length>0&&(letter==="all"||g.initial===letter));
  const filteredCount=visibleGroups.reduce((sum,g)=>sum+g.people.length,0);
  const letterHref=(initial:string)=>"/people?"+new URLSearchParams({q,role,...(initial==="all"?{}:{letter:initial})}).toString();
  return <main className="account-page omh-directory omh-people-page"><div className="account-shell">
    <Link href="/" className="back-link">← Back to Our Movie House</Link>
    <div className="eyebrow">Behind the magic</div><h1 className="omh-page-title">People of Cinema</h1>
    <p className="account-intro">Discover the actors, actresses, directors and filmmakers behind the movies in our collection.</p>
    <p><Link className="button-secondary" href="/rankings/people">Actor &amp; Director Rankings →</Link></p><div className="omh-link-grid omh-directory-links">{[["Everyone","all"],["Actors","Actor"],["Actresses","Actress"],["Directors","Director"]].map(([label,value])=><Link key={value} href={"/people?"+new URLSearchParams({q,role:value}).toString()} aria-current={role===value?"page":undefined}>{label} →</Link>)}</div>
    <section className="account-card" style={{marginBottom:24}}>
      <form action="/people" method="get" className="account-form">
        <label htmlFor="personSearch">Search by name</label><input id="personSearch" name="q" type="search" enterKeyHint="search" defaultValue={q} placeholder="Find by first or last name..." maxLength={80}/>
        <label htmlFor="personRole">Credit type</label><select id="personRole" name="role" defaultValue={role}><option value="all">All People</option>{options.map(r=><option key={r} value={r}>{r}</option>)}</select>
        <div style={{display:"flex",gap:12,flexWrap:"wrap"}}><button className="button-primary" type="submit">Search People</button><Link href="/people" className="button-secondary">Clear Filters</Link></div>
      </form>
    </section>
    {failed?<p role="alert">Unable to load the People directory. Please refresh.</p>:<>
      <nav aria-label="Browse people by last name" style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:16}}>
        {["all",...letters].map(initial=><Link key={initial} href={letterHref(initial)} scroll={false} prefetch={false} aria-current={letter===initial?"page":undefined} className={letter===initial?"button-primary":"button-secondary"} style={{minWidth:40,minHeight:40,display:"inline-flex",alignItems:"center",justifyContent:"center",padding:"8px 12px"}}>{initial==="all"?"All":initial}</Link>)}
      </nav>
      <p className="collection-count" style={{marginBottom:16}}>{filteredCount} people found · Sorted by last name A–Z</p>
      {!filteredCount?<p>No matching people found. <Link href={letterHref("all")}>Show all matching letters</Link></p>:visibleGroups.map(group=><section key={group.initial} aria-labelledby={"surname-"+(group.initial==="#"?"other":group.initial)} style={{marginBottom:28}}><h2 id={"surname-"+(group.initial==="#"?"other":group.initial)}>{group.initial}</h2><div className="omh-people-grid" style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(145px,1fr))",gap:18}}>
        {group.people.map(p=><Link key={p.id} href={"/people/"+p.id} prefetch={false} className="movie-card" style={{contentVisibility:"auto",containIntrinsicSize:"auto 270px"}}>
          <div style={{aspectRatio:"3 / 4",overflow:"hidden",background:"var(--background)",display:"flex",alignItems:"center",justifyContent:"center"}}>
            {p.photo_url?<CatalogImage thumbnailWidth={330} className="omh-person-photo" data-person-id={p.id} src={p.photo_url} alt={p.name} loading="lazy" decoding="async" style={{width:"100%",height:"100%",objectFit:"cover"}}/>:<span style={{fontSize:48,color:"var(--burgundy)"}}>{p.name.slice(0,1)}</span>}
          </div><div className="movie-card-content"><h3>{p.name}</h3><p>{p.birth_year??""}{p.death_year?"–"+p.death_year:""}</p><p>{[...(roles.get(p.person_id)??[])].join(" · ")||"Film contributor"}</p><p>{films.get(p.person_id)?.size??0} films in collection</p></div>
        </Link>)}
      </div></section>)}
    </>}
  </div></main>;
}
