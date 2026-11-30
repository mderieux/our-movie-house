import {test} from "node:test";
import assert from "node:assert/strict";
import {featureGroups,normalizeHidden,featureVisible} from "../app/lib/feature-preferences.ts";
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
