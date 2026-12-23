// Cloudflare Access verification for the admin Worker.
// Access puts a signed JWT on every request it lets through (Cf-Access-Jwt-Assertion). We verify it ourselves,
// so the admin stays closed even if Access is misconfigured or a route bypasses it.

export type AccessConfig = {
  /** e.g. "https://myteam.cloudflareaccess.com" */
  teamDomain: string;
  /** The Access application's Audience (AUD) tag. */
  aud: string;
};

type Jwk = JsonWebKey & { kid?: string };
export type KeyFetcher = (teamDomain: string) => Promise<Jwk[]>;

const b64urlBytes = (s: string): Uint8Array<ArrayBuffer> => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};
const b64urlJson = (s: string): unknown => JSON.parse(new TextDecoder().decode(b64urlBytes(s)));

let cached: { team: string; at: number; keys: Jwk[] } | null = null;

/** Access's public signing keys, cached for an hour. */
export const fetchAccessKeys: KeyFetcher = async (teamDomain) => {
  if (cached && cached.team === teamDomain && Date.now() - cached.at < 3_600_000) return cached.keys;
  const res = await fetch(`${teamDomain}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error(`Access certs: HTTP ${res.status}`);
  const keys = ((await res.json()) as { keys: Jwk[] }).keys;
  cached = { team: teamDomain, at: Date.now(), keys };
  return keys;
};

export function clearAccessKeyCache(): void {
  cached = null;
}

/** The verified email from an Access JWT, or null if the token is missing, forged, expired or for another app. */
export async function verifyAccessJwt(
  jwt: string | null,
  cfg: AccessConfig,
  fetchKeys: KeyFetcher = fetchAccessKeys,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<string | null> {
  if (!jwt || !cfg.teamDomain || !cfg.aud) return null;
  const parts = jwt.split(".");
  if (parts.length !== 3) return null;
  try {
    const header = b64urlJson(parts[0]) as { alg?: string; kid?: string };
    const payload = b64urlJson(parts[1]) as { aud?: string | string[]; iss?: string; exp?: number; nbf?: number; email?: string };
    if (header.alg !== "RS256" || !header.kid) return null;

    let key = (await fetchKeys(cfg.teamDomain)).find((k) => k.kid === header.kid);
    if (!key) {
      clearAccessKeyCache(); // keys rotate: refetch once before giving up
      key = (await fetchKeys(cfg.teamDomain)).find((k) => k.kid === header.kid);
    }
    if (!key) return null;

    const publicKey = await crypto.subtle.importKey("jwk", key, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const valid = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      publicKey,
      b64urlBytes(parts[2]),
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
    );
    if (!valid) return null;

    const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!auds.includes(cfg.aud)) return null;
    if (payload.iss !== cfg.teamDomain) return null;
    if (typeof payload.exp !== "number" || payload.exp <= nowSeconds) return null;
    if (typeof payload.nbf === "number" && payload.nbf > nowSeconds + 60) return null;
    if (typeof payload.email !== "string" || !payload.email) return null;
    return payload.email.toLowerCase();
  } catch {
    return null;
  }
}

export type AdminEnv = {
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
  /** Local development only: honoured just for requests to localhost. Never set it in production. */
  ACCESS_DEV_EMAIL?: string;
};

/** The admin's email for this request, or null. */
export async function adminEmail(request: Request, env: AdminEnv, fetchKeys?: KeyFetcher): Promise<string | null> {
  const host = new URL(request.url).hostname;
  if (env.ACCESS_DEV_EMAIL && (host === "localhost" || host === "127.0.0.1")) return env.ACCESS_DEV_EMAIL.toLowerCase();
  return verifyAccessJwt(
    request.headers.get("cf-access-jwt-assertion"),
    { teamDomain: (env.ACCESS_TEAM_DOMAIN ?? "").replace(/\/$/, ""), aud: env.ACCESS_AUD ?? "" },
    fetchKeys,
  );
}
