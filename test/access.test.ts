import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { adminEmail, clearAccessKeyCache, verifyAccessJwt, type KeyFetcher } from "../src/access.ts";

const TEAM = "https://myteam.cloudflareaccess.com";
const AUD = "aud-tag-123";
const NOW = 1_800_000_000;

const b64url = (b: Uint8Array | string) =>
  Buffer.from(typeof b === "string" ? new TextEncoder().encode(b) : b).toString("base64url");

let privateKey: CryptoKey;
let otherKey: CryptoKey;
let keys: KeyFetcher;

async function sign(payload: object, opts: { kid?: string; alg?: string; key?: CryptoKey } = {}) {
  const header = b64url(JSON.stringify({ alg: opts.alg ?? "RS256", kid: opts.kid ?? "k1" }));
  const body = b64url(JSON.stringify(payload));
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", opts.key ?? privateKey, new TextEncoder().encode(`${header}.${body}`));
  return `${header}.${body}.${b64url(new Uint8Array(sig))}`;
}
const good = { aud: [AUD], iss: TEAM, exp: NOW + 3600, nbf: NOW - 10, email: "Host@Example.com" };

before(async () => {
  const alg = { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" };
  const pair = (await crypto.subtle.generateKey(alg, true, ["sign", "verify"])) as CryptoKeyPair;
  const other = (await crypto.subtle.generateKey(alg, true, ["sign", "verify"])) as CryptoKeyPair;
  privateKey = pair.privateKey;
  otherKey = other.privateKey;
  const jwk = { ...(await crypto.subtle.exportKey("jwk", pair.publicKey)), kid: "k1" };
  keys = async (team) => (team === TEAM ? [jwk] : []);
  clearAccessKeyCache();
});

const cfg = { teamDomain: TEAM, aud: AUD };

describe("verifyAccessJwt", () => {
  it("accepts a valid token and returns the lower-cased email", async () => {
    assert.equal(await verifyAccessJwt(await sign(good), cfg, keys, NOW), "host@example.com");
  });

  const rejects: Array<[string, () => Promise<string>]> = [
    ["another app's audience", () => sign({ ...good, aud: ["someone-else"] })],
    ["another team's issuer", () => sign({ ...good, iss: "https://evil.cloudflareaccess.com" })],
    ["an expired token", () => sign({ ...good, exp: NOW - 1 })],
    ["a token not valid yet", () => sign({ ...good, nbf: NOW + 3600 })],
    ["a token with no email", () => sign({ ...good, email: undefined })],
    ["a token signed by another key", () => sign(good, { key: otherKey })],
    ["an unknown key id", () => sign(good, { kid: "k2" })],
    ["alg none", async () => `${b64url(JSON.stringify({ alg: "none", kid: "k1" }))}.${b64url(JSON.stringify(good))}.`],
    [
      "a tampered payload",
      async () => {
        const [h, , s] = (await sign(good)).split(".");
        return `${h}.${b64url(JSON.stringify({ ...good, email: "attacker@example.com" }))}.${s}`;
      },
    ],
    ["garbage", async () => "not.a.jwt"],
  ];
  for (const [name, make] of rejects) {
    it(`rejects ${name}`, async () => {
      assert.equal(await verifyAccessJwt(await make(), cfg, keys, NOW), null);
    });
  }

  it("rejects when Access isn't configured", async () => {
    assert.equal(await verifyAccessJwt(await sign(good), { teamDomain: "", aud: "" }, keys, NOW), null);
    assert.equal(await verifyAccessJwt(null, cfg, keys, NOW), null);
  });
});

describe("adminEmail", () => {
  it("honours the dev email only on localhost", async () => {
    const env = { ACCESS_DEV_EMAIL: "dev@example.com" };
    assert.equal(await adminEmail(new Request("http://localhost:8788/admin"), env, keys), "dev@example.com");
    assert.equal(await adminEmail(new Request("https://rsvpi-admin.example.workers.dev/admin"), env, keys), null);
  });

  it("reads the Access header in production", async () => {
    const jwt = await sign({ ...good, exp: Math.floor(Date.now() / 1000) + 600, nbf: undefined });
    const req = new Request("https://rsvpi-admin.example.workers.dev/admin", { headers: { "cf-access-jwt-assertion": jwt } });
    assert.equal(await adminEmail(req, { ACCESS_TEAM_DOMAIN: TEAM + "/", ACCESS_AUD: AUD }, keys), "host@example.com");
  });
});
