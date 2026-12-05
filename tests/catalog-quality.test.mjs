import {test} from "node:test";
import assert from "node:assert/strict";
import {ratingWeights,validLensScore,weightedRating} from "../app/lib/weighted-rating.ts";
import {featureVisible} from "../app/lib/feature-preferences.ts";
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
