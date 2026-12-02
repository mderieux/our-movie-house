import {test} from "node:test";
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
// Next resolves extensionless TypeScript imports; mirror that resolution only for these local tests.
registerHooks({resolve(specifier,context,next){try{return next(specifier,context);}catch(error){if(error.code==="ERR_MODULE_NOT_FOUND"&&specifier.startsWith(".")&&!/\.[a-z]+$/i.test(specifier))return next(specifier+".ts",context);throw error;}}});
const {safeNextPath,trustedAuthOrigin}=await import("../app/lib/auth-redirect.ts");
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

import {validProfileAvatar,avatarIcons} from "../app/lib/profile-avatar.ts";
test("profile avatars accept only approved icons and bounded JPEG or HTTPS",()=>{
 for(const [id] of avatarIcons)assert.equal(validProfileAvatar("/brand/avatars/"+id+".svg"),true);
 const jpeg="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAsICAoIBwsKCQoNDAsNERwSEQ8PESIZGhQcKSQrKigkJyctMkA3LTA9MCcnOEw5PUNFSElIKzZPVU5GVEBHSEX/2wBDAQwNDREPESESEiFFLicuRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUX/wAARCABgAGADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFgEBAQEAAAAAAAAAAAAAAAAAAAEF/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AkwEawAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/2Q==";
 assert.equal(validProfileAvatar(jpeg),true);
 for(const bad of ["data:image/svg+xml;base64,AAAA","/unapproved.svg","http://example.invalid/p.jpg","https://user:pass@example.invalid/p.jpg","data:image/jpeg;base64,/9j/","data:image/jpeg;base64,/9j/"+"A".repeat(16000),jpeg.slice(0,-8)])assert.equal(validProfileAvatar(bad),false);
 assert.equal(validProfileAvatar("https://example.invalid/p.jpg"),true);
 assert.equal(validProfileAvatar(""),true);
});

import {captchaToken} from "../app/lib/auth-captcha.ts";
test("captcha token extraction rejects missing, repeated, non-text and oversized tokens",()=>{
 const f=new FormData();assert.equal(captchaToken(f),undefined);
 f.set("captchaToken"," sample-token ");assert.equal(captchaToken(f),"sample-token");
 f.append("captchaToken","duplicate");assert.equal(captchaToken(f),undefined);
 f.set("captchaToken",new Blob(["bad"]),"bad.txt");assert.equal(captchaToken(f),undefined);
 f.set("captchaToken","x".repeat(2049));assert.equal(captchaToken(f),undefined);
});
