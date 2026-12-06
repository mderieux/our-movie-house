import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const migrations=["admin-wikidata-character-review","admin-movie-studio-import","admin-movie-trailers","admin-award-discovery"];
test("staged importer RPC declarations match explicit execution grants",()=>{
 for(const name of migrations){
  const sql=read("database/"+name+".sql");
  for(const match of sql.matchAll(/create function public\.(\w+)\(([^)]*)\)/gi)){
   const [,fn,args]=match;
   const types=args.split(",").map(a=>a.trim().split(/\s+/)[1]).join(",");
   assert.ok(sql.includes("revoke all on function public."+fn+"("+types+") from public,anon"),fn+" revoke");
   assert.ok(sql.includes("grant execute on function public."+fn+"("+types+") to authenticated"),fn+" grant");
  }
  assert.match(sql,/security invoker/i);
  assert.doesNotMatch(sql,/security definer/i);
  assert.match(sql,/Administrator required/);
 }
});
test("new provider imports fail closed on missing cutoff or newer title",()=>{
 const s=read("app/admin/wikidata/actions.ts");
 assert.ok(s.indexOf('requireCatalogAdmin()')>=0&&s.indexOf('requireCatalogAdmin()')<s.indexOf('.rpc('));
 assert.match(s,/settings\.error\|\|!settings\.data\|\|d\.year>settings\.data\.cutoff_year\)redirect/);
 assert.ok(s.indexOf("omh_catalog_publication_settings")<s.indexOf(".rpc("));
 const tmdb=read("app/admin/metadata/actions.ts"),disabled=tmdb.slice(tmdb.indexOf("export async function importMetadata"),tmdb.indexOf("export async function linkExistingTmdb"));
 assert.match(disabled,/await requireCatalogAdmin\(\);\s*redirect\("\/admin\/metadata\?error=import-disabled"\);/);
 assert.doesNotMatch(disabled,/\.rpc\(|\.insert\(|\.upsert\(|\.update\(/);
 const link=tmdb.slice(tmdb.indexOf("export async function linkExistingTmdb"));
 assert.ok(link.indexOf("requireCatalogAdmin()")<link.indexOf('.from("movies")'));
 assert.ok(link.includes("!tmdbPublicReady()")&&link.includes('form.get("confirm")!=="yes"')&&link.includes("m.release_year!==Number(d.release_date?.slice(0,4))")&&link.includes("normalize(m.title)!==normalize(d.title)"));
 assert.match(link,/\.update\(\{tmdb_id:id\}\)\.eq\("id",movieId\)\.is\("tmdb_id",null\)/);
 assert.doesNotMatch(link,/\.insert\(|\.upsert\(/);
});
test("trailer approval has both source recheck and database fill-only condition",()=>{
 const sql=read("database/admin-movie-trailers.sql"),action=read("app/admin/trailers/actions.ts");
 assert.match(sql,/nullif\(btrim\(trailer_url\),''\) is null/);
 assert.match(sql,/p_tmdb is null or tmdb_id=p_tmdb/);
 assert.match(action,/candidates\.some\(v=>v\.key===key\)/);
 assert.match(action,/form\.get\("confirm"\)!=="yes"/);
});
test("award and character migrations guard against existing records",()=>{
 const award=read("database/admin-award-discovery.sql"),credit=read("database/admin-wikidata-character-review.sql");
 assert.match(award,/Existing or conflicting award/);
 assert.match(award,/pg_advisory_xact_lock/);
 assert.match(award,/'pending'/);
 assert.match(credit,/Existing credit: review manually/);
 assert.match(credit,/public\.movie_cast/);
 assert.match(credit,/public\.movie_credits/);
 assert.match(credit,/omh_admin_add_credit\(p_movie,p_person,p_role,null,nullif\(btrim\(p_character\),''\)\)/);
});
