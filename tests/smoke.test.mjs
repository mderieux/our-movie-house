// Read-only deployment smoke tests. Run: npm run test:smoke
// Override with SMOKE_BASE_URL=https://<deployment>.vercel.app
import { test } from "node:test";
import assert from "node:assert/strict";

const base = new URL(process.env.SMOKE_BASE_URL || "https://our-movie-house.vercel.app");
assert.ok(base.protocol === "https:" || (base.protocol === "http:" && ["localhost","127.0.0.1"].includes(base.hostname)), "Use HTTPS or a local development server");
assert.ok(!base.username && !base.password && base.pathname === "/" && !base.search && !base.hash, "Use a bare deployment origin");

async function get(path) {
  const r = await fetch(new URL(path, base), { redirect: "manual", signal: AbortSignal.timeout(25000), headers: { Accept: "text/html,application/json,application/xml" } });
  return { status: r.status, body: await r.text(), headers: r.headers };
}

const publicPages = [
  ["/", /Great movies|Discover classic cinema/i],
  ["/people", /People of Cinema/i],
  ["/timeline", /Cinema Timeline/i],
  ["/rankings", /Global Top 100|Rankings/i],
  ["/awards", /Awards/i],
  ["/movie-of-the-month", /Movie of the Month/i],
  ["/login", /Welcome to Our Movie House/i],
  ["/education", /How to Watch|Education|Rubric/i],
  ["/collections", /Collections/i],
  ["/about", /About Our Movie House/i],
  ["/guide", /Your Guide to Our Movie House/i],
  ["/install", /Add Our Movie House to your home screen/i],
  ["/compare", /Compare Movies/i],
  ["/forgot-password", /Reset|Forgot|Password recovery/i],
];

for (const [path, expected] of publicPages) {
  test("public page: " + path, async () => {
    const r = await get(path);
    assert.equal(r.status, 200);
    assert.match(r.headers.get("content-type") || "", /text\/html/i);
    const heading = r.body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]*>/g, "") || "";
    assert.match(heading, expected);
    assert.doesNotMatch(r.body, /Application error: a server-side exception|Internal Server Error/);
  });
}

for (const path of ["/profile","/profile/features","/families","/friends","/watchlist","/admin","/admin/monthly","/admin/wikidata/images","/admin/health","/admin/releases","/admin/releases/download","/admin/recovery","/my-movie-house/collection","/notifications","/classrooms"]) {
  test("signed-out protection: " + path, async () => {
    const r = await get(path);
    if ([301,302,303,307,308].includes(r.status)) {
      const target = new URL(r.headers.get("location") || "/", base);
      assert.equal(target.origin, base.origin);
      assert.equal(target.pathname, "/login");
    } else {
      // Streaming redirects can return HTML with a sign-in screen.
      assert.equal(r.status, 200);
      assert.match(r.body, /Welcome to Our Movie House|Join Our Movie House|Sign in to|NEXT_REDIRECT[^<]*\/login/i);
      assert.doesNotMatch(r.body, /<h1[^>]*>[^<]*(?:Catalog Management|Movie of the Month Administration|Commons Poster)/i);
    }
  });
}

for (const kind of ["person","movie"]) {
  test("anonymous discovery blocked: " + kind, async () => {
    const r = await get("/api/portrait-audit-preview?kind=" + kind);
    assert.equal(r.status, 401);
    assert.match(r.headers.get("content-type") || "", /application\/json/i);
    assert.match(r.headers.get("cache-control") || "", /no-store/i);
    assert.equal(JSON.parse(r.body).error, "Sign in required");
  });
}

test("sitemap exposes public catalog URLs", async () => {
  const r = await get("/sitemap.xml");
  assert.equal(r.status, 200);
  assert.match(r.body, /<urlset\b/);
  assert.match(r.body, /<loc>https:\/\/[^<]+\/movies\/[^<]+<\/loc>/);
  assert.match(r.body, /<loc>https:\/\/[^<]+\/people\/[^<]+<\/loc>/);
  assert.doesNotMatch(r.body, /<loc>[^<]+\/(?:admin|profile|notifications)(?:[/?<])/);
});

test("robots declares sitemap", async () => {
  const r = await get("/robots.txt");
  assert.equal(r.status, 200);
  assert.match(r.body, /Sitemap:\s*https:\/\/\S+\/sitemap\.xml/i);
});

for (const next of ["//example.invalid","/\\example.invalid","/a/..//example.invalid","/%2fexample.invalid"]) {
  test("invalid callback return path: " + next, async () => {
    const r = await get("/auth/callback?next="+encodeURIComponent(next));
    assert.ok([301,302,303,307,308].includes(r.status));
    const location = new URL(r.headers.get("location") || "/", base);
    assert.equal(location.origin,base.origin);
    assert.equal(location.pathname,"/login");
  });
}


test("production manifest uses bundled icons and standalone mode", async () => {
 const r=await get("/manifest.webmanifest");assert.equal(r.status,200);const m=JSON.parse(r.body);assert.equal(m.display,"standalone");assert.equal(m.start_url,"/");assert.ok(m.icons.some(i=>i.src==="/brand/omh-icon-192.png"));assert.ok(m.icons.some(i=>i.src==="/brand/omh-maskable-512.png"&&i.purpose==="maskable"));
});
test("production security headers and disabled test-account route", async()=>{
 const r=await get("/");assert.equal(r.headers.get("x-content-type-options"),"nosniff");assert.equal(r.headers.get("x-frame-options"),"DENY");assert.equal(r.headers.get("referrer-policy"),"strict-origin-when-cross-origin");const t=await get("/profile/test-account");assert.ok(t.status===404||([301,302,303,307,308].includes(t.status)&&new URL(t.headers.get("location")||"/",base).pathname==="/login")||(t.status===200&&/NEXT_REDIRECT[^<]*\/login|NEXT_HTTP_ERROR_FALLBACK;404|Welcome to Our Movie House/i.test(t.body)));assert.doesNotMatch(t.body,/<h1[^>]*>Reset test account<\/h1>/i);
});
