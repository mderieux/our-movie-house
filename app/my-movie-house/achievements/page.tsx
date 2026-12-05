import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "../../lib/supabase/server";
import {loadOwnRatings} from "../../lib/library";

export default async function Achievements(){
 const s=await createClient();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");
 const [own,diary,owned,lists,catalog]=await Promise.allSettled([
 loadOwnRatings(),
 s.from("omh_diary_entries").select("id",{count:"exact",head:true}).eq("user_id",user.id),
 (async()=>{const ids=new Set<string>();for(let offset=0;;offset+=500){const {data,error}=await s.from("omh_owned_movies").select("movie_id,format").eq("user_id",user.id).order("movie_id").order("format").range(offset,offset+499);if(error)throw error;for(const r of data??[])ids.add(r.movie_id);if((data??[]).length<500)break;}return ids.size;})(),
 s.from("omh_movie_lists").select("id",{count:"exact",head:true}).eq("user_id",user.id),
 (async()=>{const films:{id:string;release_year:number|null;genre_1:string|null;genre_2:string|null}[]=[];for(let offset=0;;offset+=500){const {data,error}=await s.from("movies").select("id,release_year,genre_1,genre_2").order("id").range(offset,offset+499);if(error)throw error;films.push(...(data??[]));if((data??[]).length<500)break;}return films;})()
 ]);
 const scores=own.status==="fulfilled"?own.value.ratings:null;
 const rated=scores&&catalog.status==="fulfilled"?catalog.value.filter(m=>scores[m.id]!=null):null;
 const decadeCount=rated?new Set(rated.flatMap(m=>m.release_year==null?[]:[Math.floor(m.release_year/10)*10])).size:null;
 const genreCount=rated?new Set(rated.flatMap(m=>[m.genre_1,m.genre_2]).filter(Boolean)).size:null;
 const rateCount=scores?Object.keys(scores).length:null;
 const views=diary.status==="fulfilled"&&!diary.value.error?diary.value.count:null;
 const listCount=lists.status==="fulfilled"&&!lists.value.error?lists.value.count:null;
 const owns=owned.status==="fulfilled"?owned.value:null;
 const milestones:{name:string;description:string;value:number|null;target:number;symbol:string}[]=[
 {name:"First Review",description:"Rate your first movie.",value:rateCount,target:1,symbol:"★"},
 {name:"Cinema Enthusiast",description:"Rate 10 different movies.",value:rateCount,target:10,symbol:"★"},
 {name:"Film Critic",description:"Rate 25 different movies.",value:rateCount,target:25,symbol:"★"},
 {name:"Cinema Scholar",description:"Rate 50 different movies.",value:rateCount,target:50,symbol:"★"},
 {name:"Century of Cinema",description:"Rate 100 different movies.",value:rateCount,target:100,symbol:"★"},
 {name:"Time Traveler",description:"Rate films from five different decades.",value:decadeCount,target:5,symbol:"◷"},
 {name:"Genre Explorer",description:"Rate films spanning five different genres.",value:genreCount,target:5,symbol:"◇"},
 {name:"Diary Keeper",description:"Log 10 movie viewings, including rewatches.",value:views,target:10,symbol:"▤"},
 {name:"Collector",description:"Record ownership of 25 unique films.",value:owns,target:25,symbol:"▣"},
 {name:"Curator",description:"Create three custom movie lists.",value:listCount,target:3,symbol:"✦"}
 ];
 const earned=milestones.filter(m=>m.value!==null&&m.value>=m.target).length;
 return <main className="section omh-personal-extra-page"><div className="container"><Link href="/learn" className="back-link">← Learn &amp; Play</Link> <Link href="/my-movie-house" className="back-link">My Movie House →</Link><div className="eyebrow">Your cinema journey</div><h1 className="omh-page-title">My Achievements</h1><p className="account-intro">Personal milestones based on your current ratings, viewing diary, collection and lists. These are private and recalculate as your records change.</p><p className="collection-count">{earned} of {milestones.length} milestones reached{milestones.some(m=>m.value===null)?" (some activity unavailable)":""}</p><div className="omh-community-grid">{milestones.map(m=>{const complete=m.value!==null&&m.value>=m.target;return <article className={"account-card omh-achievement"+(complete?" omh-achievement-earned":"")} key={m.name}><span aria-hidden="true" className="omh-achievement-symbol">{m.symbol}</span><div className="eyebrow">{m.value===null?"Unavailable":complete?"Milestone reached":"In progress"}</div><h2>{m.name}</h2><p>{m.description}</p>{m.value!==null&&<><progress max={m.target} value={Math.min(m.value,m.target)} aria-label={m.name+" progress"}/><p>{m.value} / {m.target}</p></>}</article>;})}</div></div></main>;
}
