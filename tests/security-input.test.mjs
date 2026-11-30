import {test} from "node:test";
import assert from "node:assert/strict";
import {safeNextPath,trustedAuthOrigin} from "../app/lib/auth-redirect.ts";
import {parseCollectionCsv} from "../app/lib/collection-csv.ts";
import {parseMovieCsv} from "../app/admin/import/csv.ts";
test("safe local redirects and untrusted origins",()=>{
 for(const v of ["//example.invalid","/\\example.invalid","/a/..//example.invalid","/%2fexample.invalid","https://example.invalid","/path\nmore"])assert.equal(safeNextPath(v),"/profile");
 assert.equal(safeNextPath("/my-movie-house/collection?mode=check"),"/my-movie-house/collection?mode=check");
 assert.notEqual(trustedAuthOrigin("example.invalid"),"https://example.invalid");
});
test("collection CSV limits and literal text",()=>{
 const h="title,year,format,quantity,notes\n";
 const rows=parseCollectionCsv(h+'"O\'Brien, Example",2020,DVD,1,"<example>"');
 assert.equal(rows[0].title,"O'Brien, Example");
 assert.equal(rows[0].notes,"<example>");
 assert.throws(()=>parseCollectionCsv(h+'"unclosed,2020,DVD,1,'));
 assert.throws(()=>parseCollectionCsv(h+"x,2020,DVD,1,\n".repeat(501)));
});
test("catalog import validates CSV format and batch limits",()=>{
 const h="title,release_year,runtime_minutes,genre_1,genre_2\n";
 assert.equal(parseMovieCsv(h+"Example,1940,90,Drama,").errors.length,0);
 assert.ok(parseMovieCsv(h+"Example,1940,99999,Drama,").errors.length>0);
 assert.ok(parseMovieCsv(h+"Example,1940,90,Drama,\n".repeat(201)).errors.length>0);
});
