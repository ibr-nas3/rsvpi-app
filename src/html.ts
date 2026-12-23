// Shared HTML: escaping, the page shell and styles, response headers, and the pages that show no wedding data.

import { dir, languageName, t } from "./i18n.ts";

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s: unknown): string => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
export const multiline = (s: string) => esc(s).replace(/\n/g, "<br>");

// Fonts are self-hosted (public/fonts, SIL OFL): a third-party font CDN would leak guests' IP addresses (GDPR).
const FONTS = `
@font-face{font-family:"Instrument Serif";font-style:normal;font-weight:400;font-display:swap;src:url(/fonts/instrument-serif-latin-400-normal.woff2) format("woff2")}
@font-face{font-family:"Instrument Serif";font-style:italic;font-weight:400;font-display:swap;src:url(/fonts/instrument-serif-latin-400-italic.woff2) format("woff2")}
@font-face{font-family:Inter;font-style:normal;font-weight:100 900;font-display:swap;src:url(/fonts/inter-latin-wght-normal.woff2) format("woff2")}
@font-face{font-family:"IBM Plex Sans Arabic";font-weight:400;font-display:swap;src:url(/fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2) format("woff2");unicode-range:U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200E,U+2010-2011,U+FB50-FDFF,U+FE70-FEFC}
@font-face{font-family:"IBM Plex Sans Arabic";font-weight:600;font-display:swap;src:url(/fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2) format("woff2");unicode-range:U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200E,U+2010-2011,U+FB50-FDFF,U+FE70-FEFC}
`;

// Design tokens and the guest-facing styles. Light and dark follow the phone's setting.
const CSS = `${FONTS}
:root{color-scheme:light dark;
--bg:light-dark(#faf6f1,#13100f);--card:light-dark(#ffffff,#1d1917);--field:light-dark(#fdfbf8,#171412);
--ink:light-dark(#1c1714,#f6efe9);--muted:light-dark(#6e645d,#b1a69d);--line:light-dark(#ece4dc,#342d29);
--accent:light-dark(#c2410c,#ff9466);--tint:light-dark(#fff0e8,#3a221a);--tint-ink:light-dark(#9a3412,#ffc2a6);
--ok:light-dark(#e8f1e4,#1d2a1c);--ok-ink:light-dark(#2f5a2a,#a9d79f);--sun:light-dark(#f2b84b,#d9a43f);
--err:light-dark(#b42318,#ff8a80);--err-bg:light-dark(#fdecea,#3a1916);
--g0:light-dark(#fff4ee,#221a18);--g1:light-dark(#ffd2bf,#4a2619);--g2:light-dark(#f2d4f0,#35213d);--g3:light-dark(#d6e4ff,#1d2a40);
--serif:"Instrument Serif","IBM Plex Sans Arabic",Georgia,serif;
--sans:Inter,"IBM Plex Sans Arabic",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
--shadow:0 1px 2px rgb(40 20 10/.04),0 14px 36px -18px rgb(40 20 10/.22);
--arch:min(340px,45vw)}
*{box-sizing:border-box;min-width:0}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 var(--sans);-webkit-font-smoothing:antialiased}
html[dir=rtl] body{font-size:17px}
a{color:var(--accent);text-underline-offset:3px}
h1,h2{font-family:var(--serif);font-weight:400;letter-spacing:-.015em}
h1 em,h2 em{font-style:italic}
html[dir=rtl] :is(h1,h2){font-family:"IBM Plex Sans Arabic",var(--sans);font-weight:600;letter-spacing:0;line-height:1.25}
.hero{padding:16px max(4vw,16px) 0}
.wrap,main{max-width:680px;margin-inline:auto}
.solo{min-height:100svh;display:grid;align-content:center;padding-bottom:32px}.solo .wrap{width:100%}
.langs{display:flex;gap:2px;width:fit-content;margin:0 0 16px auto;padding:4px;border-radius:999px;background:var(--card);border:1px solid var(--line)}
html[dir=rtl] .langs{margin:0 auto 16px 0}
.langs a{color:var(--muted);text-decoration:none;font-size:14px;font-weight:500;padding:6px 14px;border-radius:999px;min-height:36px;display:inline-flex;align-items:center}
.langs [aria-current]{background:var(--ink);color:var(--bg)}
.arch{position:relative;text-align:center;padding:clamp(88px,20vw,120px) clamp(20px,6vw,56px) clamp(36px,6vw,52px);border-radius:var(--arch) var(--arch) 28px 28px;
background:radial-gradient(90% 70% at 50% 0%,var(--g1),transparent 70%),radial-gradient(70% 60% at 0% 100%,var(--g2),transparent 70%),radial-gradient(70% 60% at 100% 100%,var(--g3),transparent 70%),var(--g0)}
.arch::before{content:"✦";display:block;color:var(--accent);font-size:18px;line-height:1;margin-bottom:14px}
.arch::after{content:"";position:absolute;inset:10px;border:1px solid light-dark(rgb(255 255 255/.8),rgb(255 255 255/.09));border-radius:calc(var(--arch) - 10px) calc(var(--arch) - 10px) 20px 20px;pointer-events:none}
h1{font-size:clamp(42px,9vw,66px);line-height:1;margin:0 0 16px;text-wrap:balance}
.arch p{margin:10px auto 0;max-width:46ch;color:light-dark(#4a403a,#d6ccc4);text-wrap:pretty}
main{box-sizing:content-box;padding:24px max(4vw,16px) 72px}
.note{border-radius:16px;padding:14px 18px;margin:0 0 20px;background:var(--tint);color:var(--tint-ink);font-size:15px}
.note[role=status]{background:var(--ok);color:var(--ok-ink);font-weight:500}
.note.err{background:var(--err-bg);color:var(--err);font-weight:500}
.card{background:var(--card);border:1px solid var(--line);border-radius:24px;padding:clamp(20px,5vw,32px);margin:0 0 20px;box-shadow:var(--shadow)}
h2{font-size:clamp(32px,6vw,40px);line-height:1.05;margin:0 0 12px}
.meta{margin:0;color:var(--muted)}.meta b{color:var(--ink);font-weight:600}
.status{display:inline-flex;align-items:center;gap:8px;margin:16px 0 0;font-size:13px;font-weight:600;padding:6px 12px;border-radius:999px;background:var(--tint);color:var(--tint-ink)}
.status::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
.deadline{margin:10px 0 0;color:var(--muted);font-size:14px}
fieldset{border:0;padding:0;margin:24px 0 0}
legend{font-weight:600;padding:0;margin-bottom:10px}
.choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
.choices label{display:flex;align-items:center;justify-content:center;text-align:center;gap:10px;border:1.5px solid var(--line);border-radius:999px;padding:12px 18px;min-height:54px;cursor:pointer;font-weight:600;background:var(--field)}
.choices label:has(:checked){border-color:var(--ink);background:var(--ink);color:var(--bg)}
.choices label:has(:focus-visible){outline:3px solid var(--accent);outline-offset:2px}
input[type=radio],input[type=checkbox]{width:20px;height:20px;accent-color:var(--accent);flex:none;margin:0}
.seat{border-top:1px solid var(--line);padding:14px 0}
.seat:last-child{padding-bottom:0}
.check{display:flex;align-items:center;gap:12px;min-height:44px;cursor:pointer;font-weight:600}
.check span{color:var(--muted);font-weight:400}
.details{display:grid;gap:10px;padding-inline-start:32px;margin-top:6px}
.details label,.msg label{display:grid;gap:6px;font-size:14px;color:var(--muted)}
input[type=text],textarea{font:16px/1.4 var(--sans);color:var(--ink);background:var(--field);border:1.5px solid var(--line);border-radius:14px;padding:12px 14px;width:100%}
textarea{min-height:96px;resize:vertical}
input[type=text]:focus,textarea:focus{border-color:var(--accent);outline:0;box-shadow:0 0 0 4px var(--tint)}
summary:focus-visible,button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
details summary{cursor:pointer;font-size:14px;font-weight:500;color:var(--accent);min-height:44px;display:flex;align-items:center}
.flags{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}
.flags label{display:inline-flex;align-items:center;gap:8px;color:var(--ink);min-height:40px;padding:6px 14px;border:1.5px solid var(--line);border-radius:999px;cursor:pointer;font-size:14px}
.flags label:has(:checked){border-color:var(--accent);background:var(--tint)}
.details .inline{display:flex;align-items:center;gap:10px;color:var(--ink);min-height:44px}
.msg{margin-top:20px}
.err-text{color:var(--err);font-weight:600;font-size:14px;margin:6px 0 0}
[aria-invalid=true]{border-color:var(--err)!important}
.consent{display:flex;gap:12px;align-items:flex-start;font-size:14px;color:var(--muted);margin:8px 4px 20px}
.consent input{margin-top:2px}
button{font:600 17px/1 var(--sans);background:var(--ink);color:var(--bg);border:0;border-radius:999px;padding:18px 28px;min-height:56px;cursor:pointer;width:100%;box-shadow:0 12px 28px -14px rgb(28 23 20/.55)}
.closed-list{margin:12px 0 0;padding-inline-start:20px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.gift{margin-top:32px;text-align:center;background:radial-gradient(80% 90% at 50% 0%,var(--g1),transparent 70%),var(--card)}
.gift::before{content:"✦";display:block;color:var(--accent);margin-bottom:8px}
.gift p{margin:0 auto 16px;max-width:44ch}
.gift a{display:inline-flex;align-items:center;min-height:48px;padding:12px 24px;border-radius:999px;border:1.5px solid var(--ink);color:var(--ink);text-decoration:none;font-weight:600}
.card:has(.choice-decline:checked) .seats{display:none}
.seat:has(.coming:not(:checked)) .details{display:none}
@media (prefers-reduced-motion:no-preference){
.choices label,.flags label,.langs a,button,.gift a{transition:background .18s,border-color .18s,color .18s,transform .18s,box-shadow .18s}
}
@media (hover:hover){button:hover{transform:translateY(-1px);box-shadow:0 16px 32px -14px rgb(28 23 20/.6)}.choices label:not(:has(:checked)):hover,.flags label:hover{border-color:var(--muted)}.gift a:hover{background:var(--ink);color:var(--bg)}}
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
    "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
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
    `<div class="hero solo"><div class="wrap">${languageLinks(path, lang)}<header class="arch"><h1>${esc(title)}</h1>${lines
      .map((l) => `<p>${esc(l)}</p>`)
      .join("")}</header></div></div>`,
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
