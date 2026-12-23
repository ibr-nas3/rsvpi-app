import { handleAdmin } from "./admin.ts";
import type { Env } from "./env.ts";
import { homePage, htmlResponse, pageNotFound, pricingPage, privacyPage, uiLang } from "./html.ts";
import { runHeadcountLocks } from "./lock.ts";
import { serveMedia } from "./media.ts";
import { purgeDue, purgeMedia } from "./purge.ts";
import { getPersonal, postPersonal } from "./personal.ts";
import { currencyFor } from "./plans.ts";

const PERSONAL = /^\/i\/([A-Za-z0-9_-]{20,64})\/?$/;

const methodNotAllowed = (allow: string) => new Response("Method Not Allowed", { status: 405, headers: { allow } });

async function health(env: Env): Promise<Response> {
  const { results } = await env.DB.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations' ORDER BY name",
  ).all<{ name: string }>();
  return Response.json({ ok: true, tables: results.map((r) => r.name) });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/health") return health(env);

    // Design images, on both Workers (the admin's preview shows them too).
    if (url.pathname.startsWith("/media/")) {
      if (request.method !== "GET" && request.method !== "HEAD") return methodNotAllowed("GET, HEAD");
      return serveMedia(env.MEDIA, url.pathname.slice("/media/".length), request.method === "HEAD");
    }

    // The admin Worker (rsvpi-admin, behind Cloudflare Access) serves only /admin.
    if (env.ROLE === "admin") {
      if (url.pathname === "/") return new Response(null, { status: 302, headers: { location: "/admin" } });
      if (url.pathname === "/admin" || url.pathname.startsWith("/admin/")) return handleAdmin(request, env, url);
      return new Response("Not found", { status: 404 });
    }

    // The guest Worker never serves /admin: it falls through to the 404 page below.
    const readOnly = request.method === "GET" || request.method === "HEAD";
    const personal = PERSONAL.exec(url.pathname);
    if (personal) {
      const token = personal[1];
      if (readOnly) return getPersonal(env, token, request, url);
      if (request.method === "POST") return postPersonal(env, token, request, url);
      return methodNotAllowed("GET, HEAD, POST");
    }

    const lang = uiLang(url, request.headers.get("accept-language"));
    if (url.pathname === "/") return readOnly ? htmlResponse(homePage(lang)) : methodNotAllowed("GET, HEAD");
    if (url.pathname === "/privacy") return readOnly ? htmlResponse(privacyPage(lang)) : methodNotAllowed("GET, HEAD");
    if (url.pathname === "/pricing") {
      if (!readOnly) return methodNotAllowed("GET, HEAD");
      return htmlResponse(pricingPage(lang, currencyFor(url, request.headers.get("accept-language"), lang)));
    }
    return htmlResponse(pageNotFound(lang, url.pathname), 404);
  },

  async scheduled(controller: ScheduledController, env: Env): Promise<void> {
    const now = Math.floor(controller.scheduledTime / 1000);
    const r = await runHeadcountLocks(env.DB, now);
    if (r.released || r.locked) console.log(`headcount lock: ${r.locked} Events locked, ${r.released} Seats released`);
    for (const id of await purgeDue(env.DB, now)) {
      const images = await purgeMedia(env.MEDIA, id);
      console.log(`purge: wedding ${id} guest data deleted, ${images} images deleted`);
    }
  },
} satisfies ExportedHandler<Env>;
