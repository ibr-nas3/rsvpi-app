import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isMediaKey, mediaKey, serveMedia, sniffImage } from "../src/media.ts";

describe("sniffImage", () => {
  it("reads JPEG, PNG and WebP from their first bytes, whatever the browser claimed", () => {
    assert.equal(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
    assert.equal(sniffImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])), "image/png");
    assert.equal(sniffImage(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ")), "image/webp");
  });

  it("rejects anything else, including SVG (it can carry scripts)", () => {
    assert.equal(sniffImage(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>')), null);
    assert.equal(sniffImage(new TextEncoder().encode("GIF89a")), null);
  });
});

describe("media keys", () => {
  it("are random, scoped to the Wedding and match the served pattern", () => {
    const a = mediaKey("w_placeholder", "image/png");
    assert.match(a, /^w\/w_placeholder\/[A-Za-z0-9_-]{32}\.png$/);
    assert.notEqual(a, mediaKey("w_placeholder", "image/png"));
    assert.ok(isMediaKey(a));
    assert.ok(!isMediaKey("w/x/../../secret.png"));
  });

  it("serves 404 without a bucket or for a malformed key", async () => {
    assert.equal((await serveMedia(undefined, "w/x/abcdefghijklmnopqrstuvwxyz012345.png")).status, 404);
    const bucket = { get: async () => null };
    assert.equal((await serveMedia(bucket, "nope")).status, 404);
  });
});
