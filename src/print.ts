// Printed Invitations (GLOSSARY.md): one A5 card per Contact, carrying a QR code of their Personal Link,
// for guests who'd rather get paper than WhatsApp. The host prints from the browser (Ctrl+P).

import { encode } from "uqr";
import { openingLine, themeCss, type Design } from "./design.ts";
import { FONTS, ORNAMENT, ORNAMENT_STAR, esc } from "./html.ts";
import { dir, pick, pickMap, t } from "./i18n.ts";

export type PrintEvent = { name_i18n: string; starts_at: number; headcount_lock_at: number; venue_name: string | null; venue_address: string | null };
export type PrintGuest = { name: string; lang: string; link: string; events: PrintEvent[] };

/** A QR code as inline SVG: one path, horizontal runs merged, with the standard 4-module quiet zone. */
export function qrSvg(text: string, label: string): string {
  const { data, size } = encode(text, { ecc: "M", border: 0 });
  const q = 4;
  let d = "";
  data.forEach((row, y) => {
    for (let x = 0; x < size; x++) {
      if (!row[x]) continue;
      let run = 1;
      while (x + run < size && row[x + run]) run++;
      d += `M${x + q} ${y + q}h${run}v1h-${run}z`;
      x += run - 1;
    }
  });
  const n = size + 2 * q;
  return `<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="${esc(label)}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

function fmt(ts: number, lang: string, tz: string, time: boolean): string {
  try {
    return new Intl.DateTimeFormat(lang, {
      timeZone: tz,
      weekday: time ? "long" : undefined,
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: time ? "numeric" : undefined,
      minute: time ? "2-digit" : undefined,
    }).format(new Date(ts * 1000));
  } catch {
    return new Date(ts * 1000).toUTCString();
  }
}

const PRINT_CSS = `
@page{size:A5;margin:0}
*{box-sizing:border-box}
html,body{margin:0;background:#e9e6df;color:var(--ink);font:15px/1.5 Inter,system-ui,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.toolbar{max-width:148mm;margin:24px auto 12px;font-size:14px;color:#333}
.toolbar a{color:inherit}
.invite{width:148mm;height:210mm;margin:0 auto 24px;background:var(--card);position:relative;overflow:hidden;
  display:flex;flex-direction:column;align-items:center;text-align:center;padding:16mm 15mm 12mm;break-after:page;page-break-after:always}
.invite::before{content:"";position:absolute;inset:7mm;border:1px solid var(--gold);pointer-events:none}
.invite::after{content:"";position:absolute;inset:8.5mm;border:.5px solid var(--gold);pointer-events:none}
.orn-arch .invite::before{border-radius:64mm 64mm 0 0/48mm 48mm 0 0}
.orn-arch .invite::after{border-radius:62mm 62mm 0 0/46mm 46mm 0 0}
.orn-none .invite::before,.orn-none .invite::after{display:none}
.display{font-family:var(--serif);font-weight:var(--serif-weight)}
[dir=rtl] .display{font-family:var(--serif-ar);font-weight:var(--serif-ar-weight)}
.opening{font-family:Amiri,serif;font-size:17px;color:var(--accent);margin:0 0 3mm}
.emblem{max-height:22mm;max-width:50mm;margin:0 0 2mm}
.monogram{font-size:30px;color:var(--accent);letter-spacing:.12em;margin:0}
.rule{width:132px;height:14px;margin:3mm auto 4mm;background:var(--gold);-webkit-mask:${ORNAMENT} center/contain no-repeat;mask:${ORNAMENT} center/contain no-repeat}
.orn-none .rule{display:none}
.orn-star .rule{height:16px;-webkit-mask-image:${ORNAMENT_STAR};mask-image:${ORNAMENT_STAR}}
.orn-star .invite::after{inset:9mm;border-width:1px}
.orn-frame .invite::before{border-width:1.5px}
.salaam{font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:var(--muted);margin:0}
[dir=rtl] .salaam{letter-spacing:0;font-size:15px}
.name{font-size:32px;line-height:1.15;margin:1mm 0 3mm}
.hosts{font-family:var(--serif);font-style:italic;font-size:16px;line-height:1.45;color:var(--ink);margin:0 0 4mm;max-width:110mm}
[dir=rtl] .hosts{font-family:var(--serif-ar);font-style:normal}
.main{margin:auto 0;display:flex;flex-direction:column;align-items:center;width:100%}
.events{list-style:none;padding:0;margin:2mm 0 0;display:grid;gap:3.5mm;width:100%}
.events b{display:block;font-size:11px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:var(--accent)}
[dir=rtl] .events b{letter-spacing:0;font-size:14px}
.events span{display:block;font-size:13px;line-height:1.4}
.events .where{color:var(--muted)}
.reply{display:flex;align-items:center;gap:5mm;text-align:start;margin-top:4mm;width:100%;justify-content:center}
.qr{width:30mm;height:30mm;flex:none}
.reply p{margin:0;font-size:12px;line-height:1.45;max-width:62mm}
.reply strong{display:block;font-size:13px}
.reply .url{display:block;margin-top:1mm;font-size:8px;color:var(--muted);word-break:break-all;direction:ltr;text-align:start}
@media print{html,body{background:none}.toolbar{display:none}.invite{margin:0}}
`;

export type PrintOpts = {
  design: Design;
  defaultLang: string;
  languages: string[];
  timezone: string;
  greetingName: (lang: string) => string;
  guests: PrintGuest[];
  backHref: string;
};

export function printPage(o: PrintOpts): string {
  const d = o.design;
  const cards = o.guests.map((g) => {
    const lang = o.languages.includes(g.lang) ? g.lang : o.defaultLang;
    const opening = openingLine(d, lang, o.defaultLang);
    const hosts = pickMap(d.hosts, lang, o.defaultLang);
    const replyBy = g.events.length ? Math.min(...g.events.map((e) => e.headcount_lock_at)) : null;
    const events = g.events
      .map((e) => {
        const where = [e.venue_name, e.venue_address].filter(Boolean).join(", ");
        return `<li><b>${esc(pick(e.name_i18n, lang, o.defaultLang) ?? "")}</b><span>${esc(fmt(e.starts_at, lang, o.timezone, true))}</span>${where ? `<span class="where">${esc(where)}</span>` : ""}</li>`;
      })
      .join("");
    return `<article class="invite" lang="${esc(lang)}" dir="${dir(lang)}">
<div class="main">
${opening ? `<p class="opening" lang="${esc(opening.lang)}" dir="${dir(opening.lang)}">${esc(opening.text)}</p>` : ""}
${d.image && d.imageStyle === "emblem" ? `<img class="emblem" src="/media/${esc(d.image.key)}" alt="">` : ""}
${d.monogram ? `<p class="monogram display">${esc(d.monogram)}</p>` : ""}
<div class="rule"></div>
<p class="salaam">${esc(o.greetingName(lang))}</p>
<h2 class="name display">${esc(g.name)}</h2>
${hosts ? `<p class="hosts">${esc(hosts)}</p>` : ""}
<ul class="events">${events}</ul>
</div>
<div class="reply">${qrSvg(g.link, t(lang, "printScan"))}<p>${replyBy ? `<strong>${esc(t(lang, "printReplyBy", { date: fmt(replyBy, lang, o.timezone, false) }))}</strong>` : ""}${esc(t(lang, "printScan"))}<span class="url">${esc(g.link)}</span></p></div>
</article>`;
  });
  const n = o.guests.length;
  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Printed invitations · RSVP-I</title>
<style>${FONTS}${themeCss(d)}${PRINT_CSS}</style>
</head>
<body class="orn-${esc(d.ornament)}">
<div class="toolbar"><p><a href="${esc(o.backHref)}">← Back to guests</a></p>
<p><strong>${n} printed invitation${n === 1 ? "" : "s"}</strong>, one per page. Press Ctrl+P (⌘P on a Mac). Choose A5 paper, margins “None”, and turn on “Background graphics”. On A4, choose 2 pages per sheet and cut in half.</p>
<p>Each card's QR code opens that guest's Personal Link, so keep these private like the links themselves.</p></div>
${n ? cards.join("\n") : `<div class="toolbar"><p>No guests match. Change the filters on the guest list.</p></div>`}
</body>
</html>`;
}
