// Routing tests through the Worker's real fetch handler. The env has no DB, so any route that
// touched the database would throw: the home and not-found pages must never look anything up.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

type Worker = { fetch(request: Request, env: unknown): Promise<Response> };
// Imported by path so the Node typecheck doesn't pull in Cloudflare-only types.
const workerPath: string = "../src/index.ts";
const { default: worker } = (await import(workerPath)) as { default: Worker };

const get = (path: string, headers: Record<string, string> = {}) =>
  worker.fetch(new Request(`https://rsvpi.example${path}`, { headers }), {});

describe("site root", () => {
  it("shows a welcome page instead of a bare 'Not found'", async () => {
    const res = await get("/");
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") ?? "", /^text\/html/);
    const body = await res.text();
    assert.match(body, /invited guests/);
    assert.match(body, /personal link/);
  });

  it("reveals nothing about the wedding and is kept out of caches and search engines", async () => {
    const res = await get("/");
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.equal(res.headers.get("x-robots-tag"), "noindex, nofollow");
    const body = await res.text();
    for (const leak of ["Walimah", "walimah", "Nikah", "Amman", "Hall"]) assert.ok(!body.includes(leak), `leaks "${leak}"`);
  });

  it("speaks the visitor's language from Accept-Language, with ?lang= winning", async () => {
    const ar = await (await get("/", { "accept-language": "ar-JO,ar;q=0.9,en;q=0.8" })).text();
    assert.match(ar, /<html lang="ar" dir="rtl">/);
    const en = await (await get("/?lang=en", { "accept-language": "ar" })).text();
    assert.match(en, /<html lang="en" dir="ltr">/);
    const fr = await (await get("/", { "accept-language": "fr-FR" })).text();
    assert.match(fr, /<html lang="fr" dir="ltr">/);
    const ur = await (await get("/", { "accept-language": "ur-PK" })).text();
    assert.match(ur, /<html lang="ur" dir="rtl">/);
    const fallback = await (await get("/", { "accept-language": "de-DE" })).text();
    assert.match(fallback, /<html lang="en"/);
  });

  it("serves the privacy page in every guest language", async () => {
    for (const [lang, dirn, title] of [["en", "ltr", "Your privacy"], ["ur", "rtl", "آپ کی رازداری"], ["tr", "ltr", "Gizliliğiniz"]]) {
      const res = await get(`/privacy?lang=${lang}`);
      assert.equal(res.status, 200);
      const html = await res.text();
      assert.match(html, new RegExp(`<html lang="${lang}" dir="${dirn}">`));
      assert.match(html, new RegExp(`<h1>${title}</h1>`));
    }
  });

  it("only accepts GET and HEAD", async () => {
    const res = await worker.fetch(new Request("https://rsvpi.example/", { method: "POST" }), {});
    assert.equal(res.status, 405);
  });
});

describe("pricing page", () => {
  it("shows every plan in every guest language, without touching the database", async () => {
    for (const lang of ["en", "ar", "ur", "ms", "tr", "fr"]) {
      const res = await get(`/pricing?lang=${lang}&currency=GBP`);
      assert.equal(res.status, 200);
      const html = await res.text();
      assert.match(html, new RegExp(`<html lang="${lang}"`));
      assert.equal(html.match(/class="price"/g)?.length, 3, lang);
    }
  });

  it("prices in the currency asked for, and keeps it when switching language", async () => {
    const html = await (await get("/pricing?lang=en&currency=EUR")).text();
    assert.match(html, />€35</);
    assert.match(html, />€59</);
    assert.match(html, /href="\/pricing\?lang=fr&amp;currency=EUR"/);
    assert.match(await (await get("/pricing", { "accept-language": "en-US" })).text(), />\$35</);
  });

  it("puts the privacy promise and the refund beside the prices, and says sign-up isn't open", async () => {
    const html = await (await get("/pricing?lang=en")).text();
    assert.match(html, />£29</);
    assert.match(html, /never sold/);
    assert.match(html, /Full refund until you send your first invitation/);
    assert.match(html, /Sign-ups aren&#39;t open yet/);
    assert.match(html, /href="\/privacy\?lang=en"/);
  });

  it("only accepts GET and HEAD", async () => {
    const res = await worker.fetch(new Request("https://rsvpi.example/pricing", { method: "POST" }), {});
    assert.equal(res.status, 405);
  });
});

describe("unknown pages", () => {
  for (const path of ["/nope", "/favicon.ico", "/i/short", "/admin"]) {
    it(`${path} gets a friendly 404 page, not plain text`, async () => {
      const res = await get(path);
      assert.equal(res.status, 404);
      assert.match(res.headers.get("content-type") ?? "", /^text\/html/);
      assert.match(await res.text(), /personal link/);
    });
  }
});

describe("admin boundary", () => {
  const forged = "eyJhbGciOiJSUzI1NiIsImtpZCI6ImsxIn0.eyJlbWFpbCI6ImF0dGFja2VyQGV4YW1wbGUuY29tIn0.c2ln";

  it("the guest Worker never serves /admin, even with an Access header", async () => {
    for (const path of ["/admin", "/admin/guests", "/admin/caterer.csv"]) {
      const res = await get(path, { "cf-access-jwt-assertion": forged });
      assert.equal(res.status, 404, path);
    }
  });

  it("the admin Worker refuses requests without a valid Access token", async () => {
    const env = { ROLE: "admin", ACCESS_TEAM_DOMAIN: "https://team.cloudflareaccess.com", ACCESS_AUD: "aud" };
    for (const headers of [{}, { "cf-access-jwt-assertion": forged }] as Array<Record<string, string>>) {
      const res = await worker.fetch(new Request("https://rsvpi-admin.example/admin/guests", { headers }), env);
      assert.equal(res.status, 403);
    }
  });

  it("the admin Worker ignores the dev email outside localhost", async () => {
    const env = { ROLE: "admin", ACCESS_DEV_EMAIL: "dev@example.com" };
    const res = await worker.fetch(new Request("https://rsvpi-admin.example/admin"), env);
    assert.equal(res.status, 403);
  });

  it("the admin Worker serves nothing but /admin", async () => {
    const env = { ROLE: "admin" };
    assert.equal((await worker.fetch(new Request("https://rsvpi-admin.example/i/AAAAAAAAAAAAAAAAAAAAAAAA"), env)).status, 404);
    const root = await worker.fetch(new Request("https://rsvpi-admin.example/"), env);
    assert.equal(root.status, 302);
    assert.equal(root.headers.get("location"), "/admin");
  });
});
