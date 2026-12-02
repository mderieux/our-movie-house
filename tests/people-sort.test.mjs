import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
const source=readFileSync(new URL("../app/lib/people-sort.ts",import.meta.url),"utf8");
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {surname,surnameInitial,comparePeople}=await import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"));
test("sorts by surname rather than given name",()=>{
 const names=["James Stewart","Lauren Bacall","Humphrey Bogart","Fred Astaire","Mary Astor","Ingrid Bergman","Barbara Stanwyck"];
 assert.deepEqual(names.map((name,i)=>({name,id:String(i)})).sort(comparePeople).map(p=>p.name),["Fred Astaire","Mary Astor","Lauren Bacall","Ingrid Bergman","Humphrey Bogart","Barbara Stanwyck","James Stewart"]);
});
test("handles suffixes, particles, accents and compound surnames",()=>{
 assert.equal(surname("Douglas Fairbanks Jr."),"Fairbanks");
 assert.equal(surname("Robert De Niro"),"De Niro");
 assert.equal(surname("Jorge Martínez de Hoyos"),"Martínez de Hoyos");
 assert.equal(surname("  Charles   Chaplin  "),"Chaplin");
 assert.equal(surname("Cantinflas"),"Cantinflas");
 assert.equal(surnameInitial("Olivia de Havilland"),"H");
 assert.equal(surnameInitial("Test Éclair"),"E");
 assert.equal(surnameInitial("123"),"#");
});
test("uses deterministic ties",()=>assert.ok(comparePeople({name:"James Stewart",id:"1"},{name:"James Stewart",id:"2"})<0));
