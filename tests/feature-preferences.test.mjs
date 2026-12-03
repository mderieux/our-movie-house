import {test} from "node:test";
import assert from "node:assert/strict";
import {featureGroups,normalizeHidden,featureVisible,resolveHiddenFeatures} from "../app/lib/feature-preferences.ts";
test("invalid values ignored and preferences deduplicated",()=>assert.deepEqual(normalizeHidden(["community","fake","community","discover"]),["discover","community"]));
test("optional shortcuts hidden consistently",()=>{
 for(const path of ["/rankings","/rankings/people","/compare","/random"])assert.equal(featureVisible(path,["discover"]),false);
 for(const path of ["/friends","/families","/polls","/movie-of-the-month"])assert.equal(featureVisible(path,["community"]),false);
 assert.equal(featureVisible("/my-movie-house/library#diary",["extras"]),false);
});
test("core pages remain visible even when all optional groups are hidden",()=>{
 const hidden=featureGroups.map(g=>g.id);
 for(const path of ["/","/#movies","/watchlist","/my-movie-house/collection?mode=check","/profile","/profile/features","/notifications","/guide","/about","/admin"])assert.equal(featureVisible(path,hidden),true);
});

test("account choices override stale browser preferences, including a reset to show all",()=>{
 assert.deepEqual(resolveHiddenFeatures(["community"],["discover"]),["community"]);
 assert.deepEqual(resolveHiddenFeatures([],["discover"]),[]);
 assert.deepEqual(resolveHiddenFeatures(undefined,["discover"]),["discover"]);
 assert.deepEqual(resolveHiddenFeatures(["fake","community","community"],[]),["community"]);
});

test("fine-grained controls preserve core tools and existing parent groups",()=>{
 assert.equal(featureVisible("/movie-of-the-month",["monthly"]),false);
 assert.equal(featureVisible("/friends",["monthly"]),true);
 assert.equal(featureVisible("/events",["movie_nights"]),false);
 assert.equal(featureVisible("/families",["movie_nights"]),true);
 assert.equal(featureVisible("/trivia/awards",["trivia"]),false);
 assert.equal(featureVisible("/education",["trivia"]),true);
 assert.equal(featureVisible("/trivia/awards",["activities"]),true);
 assert.equal(featureVisible("/trivia",["activities"]),true);
 assert.equal(featureVisible("/trivia",["trivia"]),false);
 assert.equal(featureVisible("/education",["activities"]),false);
 assert.equal(featureVisible("/watchlist",["home_watchlist"]),true);
 assert.equal(featureVisible("/notifications",["activity_feed","home_overview"]),true);
 assert.equal(featureVisible("/movie-of-the-month",["community"]),false);
 assert.deepEqual(normalizeHidden(["monthly","fake","monthly","home_watchlist"]),["home_watchlist","monthly"]);
});


test("poster choices persist independently and do not hide catalog navigation",()=>{
 const keys=["poster_owned","poster_rated","poster_watchlist","poster_watched","poster_rewatch","poster_family"];
 assert.deepEqual(normalizeHidden([...keys,"unknown"]),keys);
 assert.deepEqual(resolveHiddenFeatures(["poster_family"],["poster_owned"]),["poster_family"]);
 for(const key of keys)assert.equal(featureVisible("/movies",[key]),true);
});
