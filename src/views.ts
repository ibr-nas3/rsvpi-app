// Server-rendered HTML. No client JavaScript: show/hide uses CSS :has(), so the page works without it.

import type { PersonalData } from "./db.ts";
import { dir, languageName, pick, t, type StringKey } from "./i18n.ts";
import { DIETARY_FLAGS, LIMITS, field, isOpen, visibleSeats, type Errors, type FormState } from "./rsvp.ts";

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s: unknown): string => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
const multiline = (s: string) => esc(s).replace(/\n/g, "<br>");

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

export function layout(lang: string, title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="${esc(lang)}" dir="${dir(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)}</title>
<style>${CSS}</style>
</head>
<body>
${body}
</body>
</html>`;
}

function fmtDate(ts: number, lang: string, tz: string): string {
  try {
    return new Intl.DateTimeFormat(lang, {
      timeZone: tz,
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(ts * 1000));
  } catch {
    return new Date(ts * 1000).toUTCString();
  }
}

export function notFoundPage(lang: string): string {
  return layout(
    lang,
    t(lang, "notFoundTitle"),
    `<header class="band"><div class="wrap"><h1>${esc(t(lang, "notFoundTitle"))}</h1><p>${esc(t(lang, "notFoundBody"))}</p></div></header>`,
  );
}

type PageOpts = { lang: string; languages: string[]; token: string; state: FormState; errors: Errors; saved: boolean; now: number };

export function personalPage(d: PersonalData, o: PageOpts): string {
  const { lang, errors, state, now } = o;
  const fb = d.wedding.default_lang;
  const tz = d.wedding.timezone;
  const L = (key: StringKey, vars?: Record<string, string | number>) => esc(t(lang, key, vars));
  const errFor = (name: string) => (errors[name] ? `<p class="err-text" id="e-${esc(name)}">${L(errors[name])}</p>` : "");
  const invalid = (name: string) => (errors[name] ? ` aria-invalid="true" aria-describedby="e-${esc(name)}"` : "");
  const base = `/i/${encodeURIComponent(o.token)}`;

  const langs =
    o.languages.length > 1
      ? `<nav class="langs" aria-label="Language">${o.languages
          .map(
            (l) =>
              `<a href="${base}?lang=${esc(l)}" lang="${esc(l)}"${l === lang ? ' aria-current="true"' : ""}>${esc(languageName(l))}</a>`,
          )
          .join("")}</nav>`
      : "";

  const greeting = pick(d.wedding.greeting_i18n, lang, fb);
  const header = `<header class="band"><div class="wrap">${langs}
<h1>${L("greeting", { name: d.contact.display_name })}</h1>
${greeting ? `<p>${multiline(greeting)}</p>` : ""}
<p>${L(d.invitations.length ? "intro" : "nothing")}</p></div></header>`;

  const notes: string[] = [];
  if (o.saved) notes.push(`<p class="note" role="status">${L("saved")}</p>`);
  if (Object.keys(errors).length) notes.push(`<p class="note err" role="alert">${L("fixErrors")}</p>`);
  for (const u of d.updates) {
    const msg = pick(u.message_i18n, lang, fb);
    if (msg) notes.push(`<p class="note"><b>${L("update")}:</b> ${multiline(msg)}</p>`);
  }

  const anyOpen = d.invitations.some((inv) => isOpen(inv, now));
  const cards = d.invitations.map((inv) => {
    const open = isOpen(inv, now);
    const f = state.invitations[inv.id];
    const seats = visibleSeats(d.seats, inv.id);
    const name = pick(inv.name_i18n, lang, fb) ?? "";
    const details = pick(inv.details_i18n, lang, fb);
    const directions = pick(inv.directions_i18n, lang, fb);
    const children = pick(inv.children_note_i18n, lang, fb);
    const where = [inv.venue_name, inv.venue_address].filter(Boolean).map(esc).join(", ");
    const confirmed = seats.filter((s) => s.status === "confirmed");

    const status =
      inv.status === "responded"
        ? `${L("statusComing")} · ${L("seatsLine", {
            adults: confirmed.filter((s) => s.kind === "adult").length,
            children: confirmed.filter((s) => s.kind === "child").length,
          })}`
        : inv.status === "declined"
          ? L("statusDeclined")
          : L("statusPending");

    let body = "";
    if (open && f) {
      const n = { adult: 0, child: 0 };
      const seatRows = seats
        .map((s) => {
          const sf = f.seats[s.id];
          const label = s.kind === "adult" ? L("adult", { n: ++n.adult }) : L("child", { n: ++n.child });
          const flagBoxes = DIETARY_FLAGS.map(
            (fl) =>
              `<label><input type="checkbox" name="${field.flags(s.id)}" value="${fl}"${sf.flags.includes(fl) ? " checked" : ""}> ${L(fl)}</label>`,
          ).join("");
          const dietOpen = sf.flags.length > 0 || sf.note !== "" || errors[field.note(s.id)] ? " open" : "";
          return `<div class="seat">
<label class="check"><input type="checkbox" class="coming" name="${field.coming(s.id)}" value="1"${sf.coming ? " checked" : ""}> ${label} <span>· ${L("coming")}</span></label>
<div class="details">
<label>${L("name")}<input type="text" name="${field.name(s.id)}" value="${esc(sf.name)}" maxlength="${LIMITS.name}" autocomplete="off"${invalid(field.name(s.id))}></label>${errFor(field.name(s.id))}
${s.kind === "child" ? `<label class="inline"><input type="checkbox" name="${field.infant(s.id)}" value="1"${sf.infant ? " checked" : ""}> ${L("infant")}</label>` : ""}
<details${dietOpen}><summary>${L("dietary")}</summary>
<div class="flags">${flagBoxes}</div>
<label>${L("dietaryNote")}<input type="text" name="${field.note(s.id)}" value="${esc(sf.note)}" maxlength="${LIMITS.note}" autocomplete="off"${invalid(field.note(s.id))}></label>${errFor(field.note(s.id))}
</details>
</div></div>`;
        })
        .join("");

      body = `<fieldset><legend class="sr">${esc(name)}</legend><div class="choices">
<label><input type="radio" name="${field.choice(inv.id)}" value="accept"${f.choice === "accept" ? " checked" : ""}${invalid(field.choice(inv.id))}> ${L("accept")}</label>
<label><input type="radio" class="choice-decline" name="${field.choice(inv.id)}" value="decline"${f.choice === "decline" ? " checked" : ""}> ${L("decline")}</label>
</div>${errFor(field.choice(inv.id))}</fieldset>
${seats.length ? `<fieldset class="seats"><legend>${L("whoComing")}</legend>${seatRows}</fieldset>` : ""}
<div class="msg"><label>${L("message")}<textarea name="${field.message(inv.id)}" maxlength="${LIMITS.message}"${invalid(field.message(inv.id))}>${esc(f.message)}</textarea></label>${errFor(field.message(inv.id))}</div>`;
    } else if (!open) {
      const names = confirmed.map((s) => s.attendee_name).filter(Boolean);
      body = `<p class="deadline">${L("closed")}</p>${names.length ? `<ul class="closed-list">${names.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}`;
    }

    return `<section class="card" aria-labelledby="h-${esc(inv.id)}">
<h2 id="h-${esc(inv.id)}">${esc(name)}</h2>
<p class="meta"><b>${esc(fmtDate(inv.starts_at, lang, tz))}</b></p>
${where ? `<p class="meta">${where}${inv.maps_url ? ` · <a href="${esc(inv.maps_url)}" rel="noopener noreferrer" target="_blank">${L("maps")}</a>` : ""}</p>` : ""}
${details ? `<p>${multiline(details)}</p>` : ""}
${directions ? `<p class="meta">${multiline(directions)}</p>` : ""}
${children ? `<p class="meta">${multiline(children)}</p>` : ""}
${inv.needs_reconfirm && open ? `<p class="note err">${L("reconfirm")}</p>` : ""}
<span class="status">${status}</span>
${open ? `<p class="deadline">${L("replyBy", { date: fmtDate(inv.headcount_lock_at, lang, tz) })}</p>` : ""}
${body}
</section>`;
  });

  const giftText = d.wedding.gift_enabled ? pick(d.wedding.gift_text_i18n, lang, fb) : null;
  const gift =
    d.wedding.gift_enabled && d.wedding.gift_url
      ? `<section class="card gift">${giftText ? `<p>${multiline(giftText)}</p>` : ""}<a href="${esc(d.wedding.gift_url)}" rel="noopener noreferrer" target="_blank">${L("gift")}</a></section>`
      : "";

  const form = anyOpen
    ? `<form method="post" action="${base}?lang=${esc(lang)}" novalidate>
${cards.join("")}
<label class="consent"><input type="checkbox" name="${field.consent}" value="1"${state.consent ? " checked" : ""}${invalid(field.consent)}> <span>${L("consent")}</span></label>${errFor(field.consent)}
<button type="submit">${L("send")}</button>
</form>`
    : cards.join("");

  return layout(lang, t(lang, "pageTitle"), `${header}<main>${notes.join("")}${form}${gift}</main>`);
}
