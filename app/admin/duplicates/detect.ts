export function normalized(value:string|null|undefined){return (value??"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/&/g," and ").replace(/[^\p{L}\p{N}]+/gu," ").trim().replace(/\s+/g," ");}
export type Entity={id:string;legacy:string;name:string;year:number|null;date?:string|null;qid:string|null};
export function candidateGroups(items:Entity[],kind:"movie"|"person"){
 const map=new Map<string,Entity[]>();for(const item of items){const k=normalized(item.name);if(!k)continue;const list=map.get(k)??[];list.push(item);map.set(k,list);}
 return [...map.entries()].filter(([,list])=>list.length>1).map(([key,items])=>{const dates=[...new Set(items.map(x=>x.year).filter(x=>x!==null))];return {key,items:items.sort((a,b)=>(a.year??0)-(b.year??0)||a.id.localeCompare(b.id)),reason:dates.length>1?(kind==="movie"?"Same normalized title; different years may be remakes":"Same normalized name; different birth years"):"Same normalized name/title; verify identity"};}).sort((a,b)=>a.key.localeCompare(b.key));
}
export type RawCredit={id:string;movie_id:string;person_id:string;credit_type:string|null;character_name:string|null;role_importance:string|null};
export function creditKey(c:RawCredit){return JSON.stringify([c.movie_id,c.person_id,normalized(c.credit_type),normalized(c.character_name)]);}
export function compareCredits(legacy:RawCredit[],modern:RawCredit[],movies:Entity[],people:Entity[]){
 const mm=new Map(movies.map(m=>[m.legacy,m.id])),pp=new Map(people.map(p=>[p.legacy,p.id]));
 const left=legacy.map(c=>({...c,movie_id:mm.get(c.movie_id)??"unmapped:"+c.movie_id,person_id:pp.get(c.person_id)??"unmapped:"+c.person_id}));
 const groups=(items:RawCredit[])=>{const m=new Map<string,RawCredit[]>();for(const c of items){const k=creditKey(c);const g=m.get(k)??[];g.push(c);m.set(k,g);}return m;};
 const a=groups(left),b=groups(modern);const issues:{key:string;credit:RawCredit;reason:string}[]=[];
 for(const key of new Set([...a.keys(),...b.keys()])){const l=a.get(key)??[],r=b.get(key)??[];const credit=l[0]??r[0];if(l.length>1||r.length>1)issues.push({key:key+"duplicate",credit,reason:"Repeated equivalent credits in one table"});if(!l.length||!r.length)issues.push({key:key+"missing",credit,reason:!l.length?"UUID credit has no equivalent legacy credit":"Legacy credit has no equivalent UUID credit"});if(l.length===1&&r.length===1&&normalized(l[0].role_importance)!==normalized(r[0].role_importance))issues.push({key:key+"role",credit,reason:"Role importance differs between tables"});}
 return issues.sort((a,b)=>a.key.localeCompare(b.key));
}
