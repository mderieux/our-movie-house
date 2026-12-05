import {test} from "node:test";
import assert from "node:assert/strict";
import {ratingWeights,validLensScore,weightedRating} from "../app/lib/weighted-rating.ts";
import {featureVisible} from "../app/lib/feature-preferences.ts";
import {sundayWeekStart,selectWeeklyFilm} from "../app/lib/weekly-film.ts";
const keys=Object.keys(ratingWeights);
const scores=values=>Object.fromEntries(keys.map((key,i)=>[key,values[i]]));
test("rubric weights and valid precision",()=>{
 assert.deepEqual(Object.values(ratingWeights),[25,25,20,15,10,5]);
 assert.equal(weightedRating(scores([1,1,1,1,1,1])),1);
 assert.equal(weightedRating(scores([10,10,10,10,10,10])),10);
 for(const v of [1,1.01,9.99,10])assert.equal(validLensScore(v),true);
 for(const v of [0.1,0,10.01,5.001,NaN,Infinity])assert.equal(validLensScore(v),false);
});
test("exact half-thousandth rounds upward",()=>{
 assert.equal(weightedRating(scores([5,5,5,5,5,5.01])),5.001);
 assert.equal(weightedRating(scores([9.99,10,10,10,10,10])),9.998);
});
test("weighted ratings match integer reference across 20,000 cases",()=>{
 for(let i=0;i<20000;i++){
 const values=keys.map((_,j)=>100+((i*(37+31*j)+17*j*j+Math.floor(i/(j+3)))%901));
 const numerator=values.reduce((n,v,j)=>n+BigInt(v)*BigInt(ratingWeights[keys[j]]),0n);
 const expected=Number((numerator+5n)/10n)/1000;
 assert.equal(weightedRating(scores(values.map(v=>v/100))),expected);
 }
});
test("trivia remains reachable independently of discovery, history and activities",()=>{
 const hidden=["discover","history","activities","extras","community"];
 assert.equal(featureVisible("/trivia",hidden),true);
 assert.equal(featureVisible("/trivia/awards",hidden),true);
 assert.equal(featureVisible("/learn",hidden),true);
 assert.equal(featureVisible("/explore",hidden),true);
 assert.equal(featureVisible("/explore",[...hidden,"trivia"]),false);
 assert.equal(featureVisible("/movies",hidden),true);
});
test("monthly and movie night preferences remain independent",()=>{
 assert.equal(featureVisible("/movie-of-the-month",["monthly"]),false);
 assert.equal(featureVisible("/events",["monthly"]),true);
 assert.equal(featureVisible("/events",["movie_nights"]),false);
 assert.equal(featureVisible("/movie-of-the-month",["movie_nights"]),true);
 assert.equal(featureVisible("/events",["community"]),false);
});

test("weekly feature changes at Sunday midnight Eastern, including DST",()=>{
 const before=new Date("2026-12-06T04:59:59Z"),after=new Date("2026-12-06T05:00:00Z");
 assert.equal(sundayWeekStart(before),Date.UTC(2026,10,29));
 assert.equal(sundayWeekStart(after),Date.UTC(2026,11,6));
 assert.equal(sundayWeekStart(new Date("2026-07-05T03:59:59Z")),Date.UTC(2026,5,28));
 assert.equal(sundayWeekStart(new Date("2026-07-05T04:00:00Z")),Date.UTC(2026,6,5));
 const films=[{id:"a"},{id:"b"},{id:"c"}];
 assert.notEqual(selectWeeklyFilm(films,before).id,selectWeeklyFilm(films,after).id);
 assert.equal(selectWeeklyFilm(films,after).id,selectWeeklyFilm(films,new Date("2026-12-12T23:00:00Z")).id);
});
test("midweek additions and input ordering cannot reshuffle the weekly feature",()=>{
 const films=[{id:"a",created_at:null},{id:"b",created_at:"2026-11-10T15:00:00Z"},{id:"c",created_at:null}];
 const now=new Date("2026-12-05T20:00:00Z");
 const added={id:"aa",created_at:"2026-12-05T17:00:00Z"};
 assert.equal(selectWeeklyFilm(films,now).id,selectWeeklyFilm([added,...films].reverse(),now).id);
 assert.equal(selectWeeklyFilm([added],now),null);
 assert.equal(selectWeeklyFilm([added],new Date("2026-12-06T05:00:00Z")).id,"aa");
 assert.equal(selectWeeklyFilm([],now),null);
});
