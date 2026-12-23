import { getPersonal, postPersonal, type Env } from "./personal.ts";

const PERSONAL = /^\/i\/([A-Za-z0-9_-]{20,64})\/?$/;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      const { results } = await env.DB.prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations' ORDER BY name",
      ).all<{ name: string }>();
      return Response.json({ ok: true, tables: results.map((r) => r.name) });
    }

    const personal = PERSONAL.exec(url.pathname);
    if (personal) {
      const token = personal[1];
      if (request.method === "GET" || request.method === "HEAD") return getPersonal(env, token, url);
      if (request.method === "POST") return postPersonal(env, token, request, url);
      return new Response("Method Not Allowed", { status: 405, headers: { allow: "GET, HEAD, POST" } });
    }

    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
