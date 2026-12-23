// The Personal Link page: GET shows a Contact's Invitations, POST saves their RSVP.

import { loadPersonal, savePlan, type PersonalData } from "./db.ts";
import { formStateFromDb, formStateFromSubmission, plan, type Errors, type FormState } from "./rsvp.ts";
import { notFoundPage, personalPage } from "./views.ts";

export interface Env {
  DB: D1Database;
}

const UI_LANGS = new Set(["en", "ar"]);

// Personal Links are bearer secrets: never cache them, never leak them in a Referer, keep them out of search engines.
const HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "no-store",
  "referrer-policy": "no-referrer",
  "x-robots-tag": "noindex, nofollow",
  "x-content-type-options": "nosniff",
  "content-security-policy":
    "default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
};

const html = (body: string, status = 200) => new Response(body, { status, headers: HEADERS });

function languagesOf(d: PersonalData): string[] {
  try {
    const v: unknown = JSON.parse(d.wedding.languages);
    if (Array.isArray(v) && v.length) return v.filter((x): x is string => typeof x === "string");
  } catch {
    /* fall through */
  }
  return [d.wedding.default_lang];
}

/** ?lang= if the Wedding offers it, else the Contact's preferred language, else the Wedding's default. */
function chooseLang(d: PersonalData, url: URL, languages: string[]): string {
  const asked = url.searchParams.get("lang");
  if (asked && languages.includes(asked)) return asked;
  if (languages.includes(d.contact.preferred_lang)) return d.contact.preferred_lang;
  return d.wedding.default_lang;
}

function notFound(url: URL): Response {
  const asked = url.searchParams.get("lang") ?? "en";
  return html(notFoundPage(UI_LANGS.has(asked) ? asked : "en"), 404);
}

const nowSeconds = () => Math.floor(Date.now() / 1000);

function render(d: PersonalData, url: URL, token: string, state: FormState, errors: Errors, status: number) {
  const languages = languagesOf(d);
  const lang = chooseLang(d, url, languages);
  return html(
    personalPage(d, {
      lang,
      languages,
      token,
      state,
      errors,
      saved: url.searchParams.get("saved") === "1",
      now: nowSeconds(),
    }),
    status,
  );
}

export async function getPersonal(env: Env, token: string, url: URL): Promise<Response> {
  const d = await loadPersonal(env.DB, token);
  if (!d) return notFound(url);
  return render(d, url, token, formStateFromDb(d.invitations, d.seats), {}, 200);
}

export async function postPersonal(env: Env, token: string, request: Request, url: URL): Promise<Response> {
  const d = await loadPersonal(env.DB, token);
  if (!d) return notFound(url);

  const type = request.headers.get("content-type") ?? "";
  if (!type.startsWith("application/x-www-form-urlencoded") && !type.startsWith("multipart/form-data")) {
    return new Response("Unsupported Media Type", { status: 415 });
  }
  const form = await request.formData();
  const state = formStateFromSubmission(form, d.invitations, d.seats);
  const result = plan(state, d.invitations, d.seats, nowSeconds());
  if (!result.ok) {
    url.searchParams.delete("saved");
    return render(d, url, token, state, result.errors, 422);
  }

  await savePlan(env.DB, d.contact.id, result.plan);

  // Post/Redirect/Get, so a refresh doesn't resubmit.
  const next = new URL(url.pathname, url);
  const lang = url.searchParams.get("lang");
  if (lang) next.searchParams.set("lang", lang);
  next.searchParams.set("saved", "1");
  return new Response(null, { status: 303, headers: { location: next.pathname + next.search, "cache-control": "no-store" } });
}
