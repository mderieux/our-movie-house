import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
const snapshot=JSON.parse(fs.readFileSync("app/admin/handbook/snapshot.json","utf8"));
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
test("handbook lists every page template exactly once",()=>{
 const actual=walk("app").filter(p=>p.endsWith("/page.tsx")).sort();
 assert.deepEqual(snapshot.pages.map(p=>p.source).sort(),actual);
 assert.equal(new Set(snapshot.pages.map(p=>p.route)).size,actual.length);
});
test("handbook lists each handler and has identical database seed",()=>{
 assert.deepEqual(snapshot.handlers.map(h=>h.source).sort(),walk("app").filter(p=>p.endsWith("/route.ts")).sort());
 const sql=fs.readFileSync("database/admin-master-handbook.sql","utf8");
 assert.deepEqual(JSON.parse(sql.split("$handbook$")[1]),snapshot);
});
test("handbook page uses admin guard and its admin link exists",()=>{const page=fs.readFileSync("app/admin/handbook/page.tsx","utf8");assert.match(page,/await requireCatalogAdmin\(\)/);assert.match(fs.readFileSync("app/admin/page.tsx","utf8"),/href="\/admin\/handbook"/);});
