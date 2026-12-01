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
  ["/", /Great movies|Discover Great Movies/i],
  ["/people", /People of Cinema/i],
  ["/timeline", /Cinema Timeline/i],
  ["/rankings", /Global Top 100|Rankings/i],
  ["/awards", /Awards/i],
  ["/movie-of-the-month", /Movie of the Month/i],
  ["/login", /Sign in|Join Our Movie House/i],
  ["/education", /How to Watch|Education|Rubric/i],
  ["/collections", /Collections/i],
  ["/about", /About Our Movie House/i],
  ["/guide", /Your Guide to Our Movie House/i],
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

for (const path of ["/profile","/profile/features","/families","/friends","/watchlist","/admin","/admin/monthly","/admin/wikidata/images","/admin/health","/admin/releases","/admin/releases/download"]) {
  test("signed-out protection: " + path, async () => {
    const r = await get(path);
    if ([301,302,303,307,308].includes(r.status)) {
      const target = new URL(r.headers.get("location") || "/", base);
      assert.equal(target.origin, base.origin);
      assert.equal(target.pathname, "/login");
    } else {
      // Streaming redirects can return HTML with a sign-in screen.
      assert.equal(r.status, 200);
      assert.match(r.body, /Join Our Movie House|Sign in to|NEXT_REDIRECT[^<]*\/login/i);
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

test("recovery errors distinguish invalid links from invalid email", async () => {
  const r=await get("/forgot-password?invalid=link");
  assert.equal(r.status,200);
  assert.match(r.body,/This recovery link could not be verified/i);
  assert.doesNotMatch(r.body,/Please enter a valid email address/);
});
test("recovery cooldown and service error are visible", async () => {
  const retry=await get("/forgot-password?retry=1");
  assert.equal(retry.status,200);
  assert.match(retry.body,/Too many recovery requests/i);
  const unavailable=await get("/forgot-password?unavailable=1");
  assert.equal(unavailable.status,200);
  assert.match(unavailable.body,/could not process the recovery request/i);
});
test("recovery callback with missing code has actionable error", async () => {
  const r=await get("/auth/callback?next=%2Freset-password");
  assert.ok([301,302,303,307,308].includes(r.status));
  const u=new URL(r.headers.get("location")||"/",base);
  assert.equal(u.origin,base.origin);
  assert.equal(u.pathname,"/forgot-password");
  assert.equal(u.searchParams.get("invalid"),"link");
});
test("email recovery landing requires explicit confirmation and does not consume token on GET", async () => {
  const r=await get("/forgot-password?token_hash=not-a-real-recovery-token-for-testing");
  assert.equal(r.status,200);
  assert.match(r.body,/Continue to choose a new password/i);
  assert.match(r.body,/name="token_hash"/);
});
