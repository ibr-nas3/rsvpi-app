// Shared HTML: escaping, the page shell and styles, response headers, and the pages that show no wedding data.

import { dir, languageName, t, type StringKey } from "./i18n.ts";
import { CURRENCIES, PLANS, PLAN_IDS, formatPrice, type Currency, type PlanId } from "./plans.ts";

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s: unknown): string => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
export const multiline = (s: string) => esc(s).replace(/\n/g, "<br>");

// Fonts are self-hosted (public/fonts, SIL OFL): a third-party font CDN would leak guests' IP addresses (GDPR).
const ARABIC = "U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200E,U+2010-2011,U+FB50-FDFF,U+FE70-FEFC";
// Latin and Latin Extended (Turkish ğ ş İ, Malay and French accents) as Fontsource splits them; a browser
// downloads a file only when the page uses a character in its range.
const LATIN = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const LATIN_EXT = "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF";
const latin = (family: string, style: string, weight: string, file: string, ext: boolean) =>
  `@font-face{font-family:${family};font-style:${style};font-weight:${weight};font-display:swap;src:url(/fonts/${file.replace("{s}", "latin")}) format("woff2");unicode-range:${LATIN}}` +
  (ext ? `\n@font-face{font-family:${family};font-style:${style};font-weight:${weight};font-display:swap;src:url(/fonts/${file.replace("{s}", "latin-ext")}) format("woff2");unicode-range:${LATIN_EXT}}` : "");
export const FONTS = `
${latin(`"Cormorant Garamond"`, "normal", "500", "cormorant-garamond-{s}-500-normal.woff2", true)}
${latin(`"Cormorant Garamond"`, "normal", "600", "cormorant-garamond-{s}-600-normal.woff2", true)}
${latin(`"Cormorant Garamond"`, "italic", "500", "cormorant-garamond-{s}-500-italic.woff2", true)}
${latin("Inter", "normal", "100 900", "inter-{s}-wght-normal.woff2", true)}
${latin("Italiana", "normal", "400", "italiana-{s}-400-normal.woff2", false)}
@font-face{font-family:"Reem Kufi";font-weight:400;font-display:swap;src:url(/fonts/reem-kufi-arabic-400-normal.woff2) format("woff2");unicode-range:${ARABIC}}
@font-face{font-family:"Reem Kufi";font-weight:600;font-display:swap;src:url(/fonts/reem-kufi-arabic-600-normal.woff2) format("woff2");unicode-range:${ARABIC}}
@font-face{font-family:Amiri;font-weight:400;font-display:swap;src:url(/fonts/amiri-arabic-400-normal.woff2) format("woff2");unicode-range:${ARABIC}}
@font-face{font-family:Amiri;font-weight:700;font-display:swap;src:url(/fonts/amiri-arabic-700-normal.woff2) format("woff2");unicode-range:${ARABIC}}
@font-face{font-family:"IBM Plex Sans Arabic";font-weight:400;font-display:swap;src:url(/fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2) format("woff2");unicode-range:${ARABIC}}
@font-face{font-family:"IBM Plex Sans Arabic";font-weight:600;font-display:swap;src:url(/fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2) format("woff2");unicode-range:${ARABIC}}
`;

/** A thin gold rule with a diamond in the middle: the invitation's one ornament. */
/** The "star" ornament: the rule with an eight-point star (two squares) at its centre. */
export const ORNAMENT_STAR = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='132' height='16'%3E%3Cg fill='none' stroke='%23000'%3E%3Cpath d='M0 8h54M78 8h54'/%3E%3Cpath d='M61 3h10v10H61z'/%3E%3Cpath d='M66 .9l7.1 7.1-7.1 7.1-7.1-7.1z'/%3E%3C/g%3E%3Ccircle cx='66' cy='8' r='1.6'/%3E%3C/svg%3E")`;
export const ORNAMENT = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='132' height='14'%3E%3Cg fill='none' stroke='%23b8955a'%3E%3Cpath d='M0 7h54M78 7h54'/%3E%3Cpath d='M66 1.5l5.5 5.5-5.5 5.5-5.5-5.5z'/%3E%3C/g%3E%3Ccircle cx='66' cy='7' r='1.6' fill='%23b8955a'/%3E%3C/svg%3E")`;

// Design tokens (shared with the admin) and the guest-facing styles: an ivory invitation card,
// ink and champagne gold, a classic serif. Always light: color-scheme pins every light-dark() to its light value.
const CSS = `${FONTS}
:root{color-scheme:light;
--bg:light-dark(#fdfcf9,#0e0d0b);--card:light-dark(#ffffff,#161512);--field:light-dark(#fdfcf9,#100f0d);
--ink:light-dark(#14120f,#f4efe6);--muted:light-dark(#6f6a62,#a9a397);--line:light-dark(#e9e3d8,#2b2822);
--gold:light-dark(#b8955a,#c9ad7a);--accent:light-dark(#86663a,#d2b77f);--tint:light-dark(#f8f3ea,#221e17);--tint-ink:light-dark(#6e5228,#e3cfa3);
--ok:light-dark(#f1f5ef,#18201a);--ok-ink:light-dark(#35573c,#a9cfae);--err:light-dark(#a3261c,#ff8a80);--err-bg:light-dark(#fbefed,#33191a);
--serif:"Cormorant Garamond",Amiri,Georgia,"Times New Roman",serif;--serif-weight:500;--serif-ar:Amiri,"Cormorant Garamond",Georgia,serif;--serif-ar-weight:700;
--sans:Inter,"IBM Plex Sans Arabic",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
--shadow:0 1px 2px rgb(20 18 15/.03),0 28px 56px -36px rgb(20 18 15/.22)}
*{box-sizing:border-box;min-width:0}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.65 var(--sans);-webkit-font-smoothing:antialiased}
html[dir=rtl] body{font-size:17px}
a{color:var(--accent);text-underline-offset:3px;text-decoration-thickness:1px}
h1,h2{font-family:var(--serif);font-weight:var(--serif-weight);letter-spacing:-.005em;text-wrap:balance}
html[dir=rtl] :is(h1,h2){font-family:var(--serif-ar);font-weight:var(--serif-ar-weight);letter-spacing:0;line-height:1.4}
.hero{padding:20px max(5vw,20px) 0}
.wrap,main{max-width:640px;margin-inline:auto}
.solo{min-height:100svh;display:grid;align-content:center;padding-bottom:40px}.solo .wrap{width:100%}
.solo .langs{position:absolute;top:20px;inset-inline-end:max(5vw,20px)}
.langs{display:flex;gap:20px;justify-content:flex-end}
.langs a{color:var(--muted);text-decoration:none;font-size:12px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;padding:8px 0;border-bottom:1px solid transparent}
.langs [aria-current]{color:var(--ink);border-color:var(--gold)}
.masthead{text-align:center;padding:clamp(44px,11vw,96px) 0 clamp(8px,2vw,16px)}
.masthead::before,.masthead::after,.gift::before{content:"";display:block;width:132px;height:14px;margin:0 auto 32px;background:var(--gold);-webkit-mask:${ORNAMENT} center/contain no-repeat;mask:${ORNAMENT} center/contain no-repeat}
.masthead::after{margin:40px auto 0}
.orn-none :is(.masthead,.gift)::before,.orn-none .masthead::after,.orn-arch .masthead::after{display:none}
.orn-arch .masthead{margin-top:16px;border:1px solid var(--gold);border-radius:min(320px,44vw) min(320px,44vw) 4px 4px;padding:clamp(76px,17vw,112px) clamp(20px,6vw,52px) clamp(40px,7vw,56px);position:relative}
.orn-arch .masthead::before{width:14px;height:14px;margin-bottom:24px;-webkit-mask:none;mask:none;background:none;border:1px solid var(--gold);transform:rotate(45deg);margin-inline:auto}
.orn-arch .masthead > :last-child{margin-bottom:0}
.orn-star :is(.masthead,.gift)::before,.orn-star .masthead::after{height:16px;-webkit-mask-image:${ORNAMENT_STAR};mask-image:${ORNAMENT_STAR}}
.orn-frame .masthead{margin-top:16px;border:1px solid var(--gold);outline:.5px solid var(--gold);outline-offset:-8px;border-radius:2px;padding:clamp(40px,8vw,56px) clamp(22px,6vw,52px)}
.orn-frame .masthead > :last-child{margin-bottom:0}
.masthead .art{display:block;margin:0 auto 28px;max-width:100%;height:auto}
.masthead .art-card{width:100%;border-radius:4px;box-shadow:var(--shadow)}
.masthead .art-emblem{max-height:160px;width:auto}
.masthead .opening{font:400 clamp(22px,5vw,28px)/1.6 Amiri,var(--serif-ar);color:var(--accent);margin:0 auto 18px}
.masthead .monogram{font:var(--serif-weight) clamp(34px,8vw,48px)/1 var(--serif);letter-spacing:.12em;color:var(--accent);margin:8px auto 28px}
html[dir=rtl] .monogram{font-family:var(--serif)}
.masthead .hosts{font:italic var(--serif-weight) clamp(19px,4.4vw,23px)/1.45 var(--serif);color:var(--ink);margin:4px auto 16px}
html[dir=rtl] .masthead .hosts{font:400 19px/1.8 var(--serif-ar);font-style:normal}
.verse{margin:28px auto 0;max-width:40ch}
.verse p{margin:0 0 6px;font:italic var(--serif-weight) 18px/1.55 var(--serif);color:var(--ink)}
.verse p:lang(ar){font:400 20px/1.9 Amiri,var(--serif-ar);font-style:normal}
.verse cite{display:block;font-style:normal;font-size:11.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-bottom:12px}
.verse cite:lang(ar){letter-spacing:0;font-size:13px}
h1{font-size:clamp(46px,10.5vw,78px);line-height:1.02;margin:0 0 20px}
.masthead p{margin:12px auto 0;max-width:42ch;color:var(--muted);text-wrap:pretty}
main{box-sizing:content-box;padding:40px max(5vw,20px) 88px}
.note{border-radius:4px;padding:14px 18px;margin:0 0 24px;background:var(--tint);color:var(--tint-ink);font-size:15px;border:1px solid var(--line)}
.note[role=status]{background:var(--ok);color:var(--ok-ink);border-color:transparent;text-align:center}
.note.err{background:var(--err-bg);color:var(--err);border-color:transparent}
.card{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:clamp(28px,7vw,52px) clamp(22px,6vw,48px);margin:0 0 28px;box-shadow:var(--shadow);text-align:center}
.card :is(fieldset,.msg,.closed-list,.note){text-align:start}
h2{font-size:clamp(36px,8vw,48px);line-height:1.05;margin:0 0 16px}
.meta{margin:4px 0 0;color:var(--muted)}
.meta b{display:block;color:var(--ink);font-weight:500;font-size:12.5px;letter-spacing:.14em;text-transform:uppercase;margin-bottom:10px}
html[dir=rtl] .meta b{letter-spacing:0;font-size:15px;font-weight:600}
.card > p:not(.meta,.deadline,.note){color:var(--ink);max-width:46ch;margin:14px auto 0}
.status{display:inline-flex;align-items:center;gap:8px;margin:22px 0 0;font-size:12px;font-weight:500;letter-spacing:.02em;padding:6px 14px;border-radius:999px;background:var(--tint);color:var(--tint-ink);border:1px solid light-dark(#efe5d2,#3a3122)}
.deadline{margin:10px 0 0;color:var(--muted);font-size:13px}
fieldset{border:0;padding:0;margin:28px 0 0}
.card > fieldset:first-of-type{border-top:1px solid var(--line);padding-top:28px;margin-top:28px}
legend{font-weight:600;font-size:14px;padding:0;margin-bottom:12px}
.choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
.choices label{display:flex;align-items:center;justify-content:center;text-align:center;gap:10px;border:1px solid var(--line);border-radius:4px;padding:14px 18px;min-height:56px;cursor:pointer;font-weight:500;background:var(--field)}
.choices label:has(:checked){border-color:var(--ink);background:var(--ink);color:var(--bg)}
.choices label:has(:focus-visible){outline:2px solid var(--gold);outline-offset:3px}
input[type=radio],input[type=checkbox]{width:18px;height:18px;accent-color:var(--gold);flex:none;margin:0}
.seat{border-top:1px solid var(--line);padding:16px 0}
.seat:last-child{padding-bottom:0}
.check{display:flex;align-items:center;gap:12px;min-height:44px;cursor:pointer;font-weight:500}
.check span{color:var(--muted);font-weight:400}
.details{display:grid;gap:10px;margin-top:8px}
.seat-h{margin:0;font-weight:500}
.counts{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:0 0 8px}
.counts label{display:grid;gap:6px;font-size:13px;color:var(--muted)}
.counts select{font:500 17px/1.3 var(--sans);color:var(--ink);background:var(--field) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%236f6a62' stroke-width='1.5'/%3E%3C/svg%3E") no-repeat right 16px center;border:1px solid var(--line);border-radius:4px;padding:13px 44px 13px 16px;width:100%;min-height:54px;appearance:none;cursor:pointer}
html[dir=rtl] .counts select{background-position:left 16px center;padding:13px 16px 13px 44px}
.counts select:focus{border-color:var(--ink);outline:0;box-shadow:0 0 0 3px var(--tint)}
.details label,.msg label{display:grid;gap:6px;font-size:13px;color:var(--muted)}
input[type=text],textarea{font:16px/1.4 var(--sans);color:var(--ink);background:var(--field);border:1px solid var(--line);border-radius:4px;padding:12px 14px;width:100%}
textarea{min-height:100px;resize:vertical}
input[type=text]:focus,textarea:focus{border-color:var(--ink);outline:0;box-shadow:0 0 0 3px var(--tint)}
summary:focus-visible,button:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
details summary{cursor:pointer;font-size:13px;font-weight:500;color:var(--accent);min-height:44px;display:flex;align-items:center}
.flags{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 10px}
.flags label{display:inline-flex;align-items:center;gap:8px;color:var(--ink);min-height:40px;padding:6px 14px;border:1px solid var(--line);border-radius:999px;cursor:pointer;font-size:14px}
.flags label:has(:checked){border-color:var(--gold);background:var(--tint)}
.details .inline{display:flex;align-items:center;gap:10px;color:var(--ink);min-height:44px}
.msg{margin-top:24px}
.err-text{color:var(--err);font-weight:600;font-size:13px;margin:6px 0 0}
[aria-invalid=true]{border-color:var(--err)!important}
.consent{display:flex;gap:12px;align-items:flex-start;font-size:13px;color:var(--muted);margin:8px 2px 24px}
.consent input{margin-top:2px}
button{font:600 13px/1 var(--sans);letter-spacing:.18em;text-transform:uppercase;background:var(--ink);color:var(--bg);border:0;border-radius:4px;padding:20px 28px;min-height:58px;cursor:pointer;width:100%}
html[dir=rtl] button{letter-spacing:0;font-size:16px}
.closed-list{margin:14px 0 0;padding-inline-start:20px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.gift{margin-top:48px}
.privacy{margin:56px auto 8px;max-width:520px;text-align:center;font-size:13px;line-height:1.6;color:var(--muted)}.privacy p{margin:0 0 6px}.privacy a{color:var(--ink)}
.policy{text-align:start}.policy h2{font-family:var(--serif);font-weight:var(--serif-weight);font-size:22px;margin:24px 0 6px;color:var(--ink)}.policy h2:first-child{margin-top:0}.policy p{margin:0;color:var(--ink);line-height:1.65}
html[dir=rtl] .policy h2{font-family:var(--serif-ar);font-weight:var(--serif-ar-weight)}
.plans{display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin:0 0 28px}.plans .card{margin:0;padding:32px 16px}.card.notes > p{margin:0 0 14px;max-width:none}.card.notes > p:last-child{margin:0}
.plans h2{font-family:var(--serif);font-weight:var(--serif-weight);font-size:24px;margin:0;color:var(--ink)}html[dir=rtl] .plans h2{font-family:var(--serif-ar);font-weight:var(--serif-ar-weight)}
.plans .price{font:var(--serif-weight) 44px/1.1 var(--serif);color:var(--ink);margin:16px 0 4px}.plans .card > p.sub{font-size:13px;color:var(--muted);margin:6px auto 0}
.currencies{justify-content:center;margin:0 0 20px}.soon{text-align:center;color:var(--muted);margin:0 auto 28px;max-width:46ch}
.gift::before{margin-bottom:22px}
.gift p{margin:0 auto 22px;max-width:40ch;font:var(--serif-weight) 22px/1.4 var(--serif)}
html[dir=rtl] .gift p{font:400 20px/1.7 var(--serif-ar)}
.gift a{display:inline-flex;align-items:center;min-height:48px;padding:12px 28px;border-radius:4px;border:1px solid var(--ink);color:var(--ink);text-decoration:none;font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase}
html[dir=rtl] .gift a{letter-spacing:0;font-size:15px}
.card:has(.choice-decline:checked) .seats{display:none}
@media (prefers-reduced-motion:no-preference){.choices label,.flags label,.langs a,button,.gift a{transition:background .2s,border-color .2s,color .2s,opacity .2s}}
@media (hover:hover){button:hover{opacity:.88}.choices label:not(:has(:checked)):hover,.flags label:hover{border-color:var(--gold)}.gift a:hover{background:var(--ink);color:var(--bg)}.langs a:hover{color:var(--ink)}}
`;

export function layout(lang: string, title: string, body: string, extraCss = "", bodyClass = "", head = ""): string {
  return `<!DOCTYPE html>
<html lang="${esc(lang)}" dir="${dir(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)}</title>${head}
<style>${CSS}${extraCss}</style>
</head>
<body${bodyClass ? ` class="${esc(bodyClass)}"` : ""}>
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
    "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
};

export const htmlResponse = (body: string, status = 200, headers: Record<string, string> = {}) =>
  new Response(body, { status, headers: { ...HEADERS, ...headers } });

/** The admin's Design page runs one same-origin script (src/card-script.ts) that draws and uploads the Invite Card. */
export const DESIGN_PAGE_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; script-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

/** Languages the app has UI strings for; the first is the fallback. */
/** Languages the guest pages are translated into (src/i18n.ts, src/locales). */
export const UI_LANGS = ["en", "ar", "ur", "ms", "tr", "fr"];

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

/** `query` is kept on every link (e.g. "&currency=EUR" on /pricing). */
function languageLinks(path: string, lang: string, query = ""): string {
  return `<nav class="langs" aria-label="Language">${UI_LANGS.map(
    (l) => `<a href="${esc(path)}?lang=${l}${esc(query)}" lang="${l}"${l === lang ? ' aria-current="true"' : ""}>${esc(languageName(l))}</a>`,
  ).join("")}</nav>`;
}

/** A page with no wedding data: just a heading and guidance, in the visitor's language. */
function plainPage(lang: string, path: string, title: string, lines: string[]): string {
  return layout(
    lang,
    title,
    `<div class="hero solo"><div class="wrap">${languageLinks(path, lang)}<header class="masthead"><h1>${esc(title)}</h1>${lines
      .map((l) => `<p>${esc(l)}</p>`)
      .join("")}</header></div></div>`,
  );
}

/** The site root. Deliberately shows nothing about any wedding (docs/v1-scope.md: no public page). */
/** /privacy: what happens to a guest's details, in plain words. Every claim here must stay true (docs/v1-scope.md). */
export function privacyPage(lang: string): string {
  const L = (k: StringKey) => esc(t(lang, k));
  const sections = (["Who", "What", "Not", "Where", "When", "Link", "Ask"] as const)
    .map((k) => `<h2>${L(`p${k}H`)}</h2><p>${L(`p${k}`)}</p>`)
    .join("");
  return layout(
    lang,
    t(lang, "privacyTitle"),
    `<div class="hero"><div class="wrap">${languageLinks("/privacy", lang)}<header class="masthead"><h1>${L("privacyTitle")}</h1><p class="intro">${L("privacyIntro")}</p></header>
<main><section class="card policy">${sections}</section></main></div></div>`,
  );
}

const PLAN_KEY: Record<PlanId, StringKey> = { free: "planSmall", wedding: "planWedding", large: "planLarge" };

/** /pricing: the plans (src/plans.ts) in the visitor's language and currency, with the privacy promise beside them. */
export function pricingPage(lang: string, currency: Currency): string {
  const L = (k: StringKey) => esc(t(lang, k));
  const num = new Intl.NumberFormat(lang);
  const plans = PLAN_IDS.map((id) => {
    const p = PLANS[id];
    const price = p.price ? formatPrice(p.price[currency], currency, lang) : t(lang, "planFree");
    return `<section class="card"><h2>${L(PLAN_KEY[id])}</h2><p class="price">${esc(price)}</p>${p.price ? `<p class="sub">${L("planOnce")}</p>` : ""}<p class="sub">${esc(t(lang, "planHouseholds", { n: num.format(p.households) }))}</p></section>`;
  }).join("");
  const currencies = `<nav class="langs currencies" aria-label="${L("pricingCurrency")}">${CURRENCIES.map(
    (c) => `<a href="/pricing?lang=${esc(lang)}&amp;currency=${c}"${c === currency ? ' aria-current="true"' : ""}>${c}</a>`,
  ).join("")}</nav>`;
  const notes = (["pricingHouseholds", "pricingIncluded", "pricingPrivacy", "pricingRefund", "pricingTax"] as const).map((k) => `<p>${L(k)}</p>`).join("");
  return layout(
    lang,
    t(lang, "pricingTitle"),
    `<div class="hero"><div class="wrap">${languageLinks("/pricing", lang, `&currency=${currency}`)}<header class="masthead"><h1>${L("pricingTitle")}</h1><p class="intro">${L("pricingIntro")}</p></header>
<main><p class="soon">${L("pricingSoon")}</p>${currencies}<div class="plans">${plans}</div><section class="card policy notes">${notes}</section>
<footer class="privacy"><a href="/privacy?lang=${esc(lang)}">${L("privacyLink")}</a></footer></main></div></div>`,
  );
}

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
