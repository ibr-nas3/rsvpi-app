import { homePage, htmlResponse, pageNotFound, uiLang } from "./html.ts";
import { getPersonal, postPersonal, type Env } from "./personal.ts";

const PERSONAL = /^\/i\/([A-Za-z0-9_-]{20,64})\/?$/;

const methodNotAllowed = (allow: string) => new Response("Method Not Allowed", { status: 405, headers: { allow } });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const readOnly = request.method === "GET" || request.method === "HEAD";

    if (url.pathname === "/health") {
      const { results } = await env.DB.prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations' ORDER BY name",
      ).all<{ name: string }>();
      return Response.json({ ok: true, tables: results.map((r) => r.name) });
    }

    const personal = PERSONAL.exec(url.pathname);
    if (personal) {
      const token = personal[1];
      if (readOnly) return getPersonal(env, token, request, url);
      if (request.method === "POST") return postPersonal(env, token, request, url);
      return methodNotAllowed("GET, HEAD, POST");
    }

    const lang = uiLang(url, request.headers.get("accept-language"));
    if (url.pathname === "/") return readOnly ? htmlResponse(homePage(lang)) : methodNotAllowed("GET, HEAD");
    return htmlResponse(pageNotFound(lang, url.pathname), 404);
  },
} satisfies ExportedHandler<Env>;
