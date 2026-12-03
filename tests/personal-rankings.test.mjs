import test from "node:test";
import assert from "node:assert/strict";
import {personalRankMap} from "../app/lib/personal-rankings.ts";
const films=[{id:"c",title:"Charlie",release_year:1950},{id:"b",title:"Bravo",release_year:1940},{id:"a",title:"Alpha",release_year:1960},{id:"u",title:"Unrated",release_year:1970}];
test("personal ranking uses full scores, stable ties and excludes unrated films",()=>{const rank=personalRankMap(films,{a:9.755,b:9.755,c:9.754});assert.deepEqual([...rank],[["a",1],["b",2],["c",3]]);assert.equal(rank.has("u"),false);});
test("ranking recomputes after a rating change and has no maximum",()=>{const many=Array.from({length:150},(_,i)=>({id:String(i),title:String(i),release_year:null}));const scores=Object.fromEntries(many.map((m,i)=>[m.id,10-i/100]));assert.equal(personalRankMap(many,scores).get("149"),150);scores["149"]=11;assert.equal(personalRankMap(many,scores).get("149"),1);});
