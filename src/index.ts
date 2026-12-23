export interface Env {
  DB: D1Database;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      const { results } = await env.DB.prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations' ORDER BY name",
      ).all<{ name: string }>();
      return Response.json({ ok: true, tables: results.map((r) => r.name) });
    }

    return new Response("rsvpi: nothing here yet", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
