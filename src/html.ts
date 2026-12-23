// Shared HTML: escaping, the page shell and styles, response headers, and the pages that show no wedding data.

import { dir, languageName, t } from "./i18n.ts";

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s: unknown): string => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
export const multiline = (s: string) => esc(s).replace(/\n/g, "<br>");

// System fonts only: loading web fonts from a third-party CDN would leak guests' IP addresses (GDPR).
const CSS = `
:root{color-scheme:light dark;--bg:light-dark(#ffffff,#0c1a1b);--card:light-dark(#ffffff,#122627);--ink:light-dark(#18211f,#e9f0ee);
--muted:light-dark(#52605c,#a5b5b0);--line:light-dark(#d9e0dd,#274142);--band:#0f3d3e;--band-ink:#f4efe4;--gold:#c9a25a;
--accent:light-dark(#0f5c5d,#7cc7c0);--err:light-dark(#b3261e,#ff8a80);--ok:light-dark(#e6f2ef,#163332)}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 "Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Noto Naskh Arabic","Geeza Pro","Times New Roman",serif}
html[dir=rtl] body{font-family:"Noto Naskh Arabic","Geeza Pro","Arabic Typesetting","Times New Roman",serif;font-size:18px}
a{color:var(--accent)}
.band{background:var(--band);color:var(--band-ink);padding:28px max(5vw,16px) 40px;border-bottom:4px solid var(--gold)}
.band .wrap,main{max-width:720px;margin-inline:auto}
.langs{display:flex;gap:16px;justify-content:flex-end;font:15px/1 system-ui,sans-serif}
.langs a{color:var(--band-ink);padding:10px 0}.langs [aria-current]{font-weight:700;text-decoration:none}
h1{font-size:clamp(32px,6vw,46px);line-height:1.1;font-weight:500;margin:24px 0 12px}
.band p{margin:6px 0;max-width:60ch;color:#dfe8e3}
main{padding:24px max(4vw,16px) 64px}
.note{border-radius:10px;padding:14px 16px;margin:0 0 20px;background:var(--ok);font:16px/1.5 system-ui,sans-serif}
.note.err{background:transparent;border:2px solid var(--err);color:var(--err)}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:22px clamp(16px,4vw,28px);margin:0 0 24px;box-shadow:0 1px 0 var(--line)}
h2{font-size:28px;line-height:1.15;font-weight:500;margin:0 0 8px}
.meta{margin:0;color:var(--muted)}.meta b{color:var(--ink);font-weight:600}
.status{display:inline-block;margin:14px 0 4px;font:600 14px/1 system-ui,sans-serif;padding:8px 12px;border-radius:999px;background:var(--ok)}
.deadline{margin:6px 0 0;color:var(--muted);font:15px/1.4 system-ui,sans-serif}
fieldset{border:0;padding:0;margin:20px 0 0}
legend{font-weight:600;padding:0;margin-bottom:8px}
.choices{display:flex;flex-wrap:wrap;gap:10px}
.choices label{flex:1 1 200px;display:flex;align-items:center;gap:10px;border:2px solid var(--line);border-radius:12px;padding:12px 14px;min-height:52px;cursor:pointer}
.choices label:has(:checked){border-color:var(--accent);background:var(--ok)}
input[type=radio],input[type=checkbox]{width:22px;height:22px;accent-color:var(--accent);flex:none;margin:0}
.seat{border-top:1px solid var(--line);padding:14px 0}
.check{display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer}
.check span{color:var(--muted)}
.details{display:grid;gap:10px;padding-inline-start:32px;margin-top:4px}
.details label,.msg label{display:grid;gap:4px;font:15px/1.4 system-ui,sans-serif;color:var(--muted)}
input[type=text],textarea{font:16px/1.4 system-ui,sans-serif;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:10px 12px;width:100%}
textarea{min-height:88px;resize:vertical}
input:focus-visible,textarea:focus-visible,summary:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
details summary{cursor:pointer;font:15px/1.4 system-ui,sans-serif;color:var(--accent);min-height:44px;display:flex;align-items:center}
.flags{display:flex;flex-wrap:wrap;gap:6px 18px;margin:4px 0 8px}
.flags label,.details .inline{display:flex;align-items:center;gap:8px;color:var(--ink);min-height:44px}
.msg{margin-top:18px}
.err-text{color:var(--err);font:600 14px/1.4 system-ui,sans-serif;margin:6px 0 0}
[aria-invalid=true]{border-color:var(--err)!important}
.consent{display:flex;gap:12px;align-items:flex-start;font:15px/1.5 system-ui,sans-serif;margin:8px 0 20px}
.consent input{margin-top:2px}
button{font:600 17px/1 system-ui,sans-serif;background:var(--accent);color:light-dark(#fff,#0c1a1b);border:0;border-radius:12px;padding:16px 28px;min-height:52px;cursor:pointer;width:100%}
.closed-list{margin:12px 0 0;padding-inline-start:20px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.gift{text-align:center}.gift a{display:inline-block;margin-top:8px;font-weight:600}
.card:has(.choice-decline:checked) .seats{display:none}
.seat:has(.coming:not(:checked)) .details{display:none}
@media (prefers-reduced-motion:no-preference){.choices label{transition:border-color .15s,background .15s}}
`;

export function layout(lang: string, title: string, body: string, extraCss = ""): string {
  return `<!DOCTYPE html>
<html lang="${esc(lang)}" dir="${dir(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)}</title>
<style>${CSS}${extraCss}</style>
</head>
<body>
${body}
</body>
</html>`;
}

// Every page is private: never cache, never leak the URL in a Referer, keep out of search engines, no scripts.
export const HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "no-store",
  "referrer-policy": "no-referrer",
  "x-robots-tag": "noindex, nofollow",
  "x-content-type-options": "nosniff",
  "content-security-policy":
    "default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
};

export const htmlResponse = (body: string, status = 200) => new Response(body, { status, headers: HEADERS });

/** Languages the app has UI strings for; the first is the fallback. */
export const UI_LANGS = ["en", "ar"];

/** ?lang= if supported, else the first supported language in Accept-Language, else English. */
export function uiLang(url: URL, acceptLanguage: string | null): string {
  const asked = url.searchParams.get("lang");
  if (asked && UI_LANGS.includes(asked)) return asked;
  const preferred = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { lang: tag.toLowerCase().split("-")[0], q: q ? Number(q.slice(2)) : 1 };
    })
    .filter((x) => x.lang && x.q > 0)
    .sort((a, b) => b.q - a.q);
  return preferred.find((x) => UI_LANGS.includes(x.lang))?.lang ?? UI_LANGS[0];
}

function languageLinks(path: string, lang: string): string {
  return `<nav class="langs" aria-label="Language">${UI_LANGS.map(
    (l) => `<a href="${esc(path)}?lang=${l}" lang="${l}"${l === lang ? ' aria-current="true"' : ""}>${esc(languageName(l))}</a>`,
  ).join("")}</nav>`;
}

/** A page with no wedding data: just a heading and guidance, in the visitor's language. */
function plainPage(lang: string, path: string, title: string, lines: string[]): string {
  return layout(
    lang,
    title,
    `<header class="band"><div class="wrap">${languageLinks(path, lang)}<h1>${esc(title)}</h1>${lines
      .map((l) => `<p>${esc(l)}</p>`)
      .join("")}</div></header>`,
  );
}

/** The site root. Deliberately shows nothing about any wedding (docs/v1-scope.md: no public page). */
export function homePage(lang: string): string {
  return plainPage(lang, "/", t(lang, "welcomeTitle"), [t(lang, "welcomeBody"), t(lang, "welcomeHint")]);
}

/** A Personal Link whose token matches no Contact. */
export function notFoundPage(lang: string, path: string): string {
  return plainPage(lang, path, t(lang, "notFoundTitle"), [t(lang, "notFoundBody")]);
}

/** Any other unknown address. */
export function pageNotFound(lang: string, path: string): string {
  return plainPage(lang, path, t(lang, "pageNotFoundTitle"), [t(lang, "welcomeBody"), t(lang, "welcomeHint")]);
}
