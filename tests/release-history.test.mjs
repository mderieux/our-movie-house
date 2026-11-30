import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const data=JSON.parse(readFileSync(new URL("../app/admin/releases/release-history.json",import.meta.url),"utf8"));
test("release archive has unique deployment IDs, valid dates and matching notes",()=>{
 assert.ok(data.deployments.length>0);
 assert.equal(new Set(data.deployments.map(x=>x.id)).size,data.deployments.length);
 for(const d of data.deployments){assert.match(d.id,/^dpl_[A-Za-z0-9]+$/);assert.ok(Number.isFinite(Date.parse(d.date)));if(d.sha)assert.match(d.sha,/^[a-f0-9]{40}$/);if(d.url)assert.match(d.url,/^https:\/\/[a-z0-9.-]+\.vercel\.app$/i);}
 for(const n of data.details)assert.ok(data.deployments.some(d=>d.id===n.id));
 assert.ok(data.draft.sections.deferred.length>0);
});
test("release routes enforce administrator access",()=>{
 for(const path of ["../app/admin/releases/page.tsx","../app/admin/releases/download/route.ts"])assert.match(readFileSync(new URL(path,import.meta.url),"utf8"),/await requireCatalogAdmin\(\)/);
});

test("published content updates are separated from deployment attempts",()=>{assert.ok(data.dataUpdates.some(x=>x.title==="Seasonal & Themed Collections"));assert.ok(data.dataUpdates.every(x=>x.date&&x.status&&x.description));});

test("release notes check applies to production pull requests without deploying",()=>{const wf=readFileSync(new URL('../.github/workflows/release-notes.yml',import.meta.url),'utf8');assert.match(wf,/pull_request:/);assert.match(wf,/branches: \[main\]/);assert.match(wf,/Production-bound changes require updated release notes/);assert.doesNotMatch(wf,/vercel deploy/);});
