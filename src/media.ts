// Host-uploaded images (a Design's card, photo or monogram), kept in R2 under the Wedding's prefix
// `w/<wedding id>/` so they are deleted with the Wedding. Keys are random, so they can't be guessed.

import { token } from "./ids.ts";

export const MEDIA_MAX_BYTES = 2 * 1024 * 1024;

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
export type ImageType = keyof typeof EXT;

const KEY = /^w\/[A-Za-z0-9_-]{1,64}\/[A-Za-z0-9_-]{32}\.(?:jpg|png|webp)$/;

/** The image type from its first bytes; the browser's claimed type is not trusted. */
export function sniffImage(b: Uint8Array): ImageType | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x)) return "image/png";
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

export const isMediaKey = (key: string): boolean => KEY.test(key);

export function mediaKey(weddingId: string, type: ImageType): string {
  return `w/${weddingId}/${token(24)}.${EXT[type]}`;
}

/** The part of R2Bucket this module reads (kept structural so it's testable under Node). */
type Bucket = { get(key: string): Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string } } | null> };

/** GET /media/<key>: the object, or 404. Never cached by shared caches; a new upload gets a new key. */
export async function serveMedia(bucket: Bucket | undefined, key: string, head = false): Promise<Response> {
  const notFound = () => new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
  if (!bucket || !isMediaKey(key)) return notFound();
  const obj = await bucket.get(key);
  if (!obj) return notFound();
  return new Response(head ? null : obj.body, {
    headers: {
      "content-type": obj.httpMetadata?.contentType ?? "application/octet-stream",
      "cache-control": "private, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'",
      "referrer-policy": "no-referrer",
      "x-robots-tag": "noindex",
    },
  });
}
