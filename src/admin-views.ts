// Admin pages. English only for now; host-written text is shown in the Wedding's default language.

import type { AdminWedding, ContactDetail, EventRow, EventStats } from "./admin-db.ts";
import { STATUS_FILTERS, type Guest, type GuestFilter } from "./admin-logic.ts";
import { esc, layout } from "./html.ts";
import { languageName, pick } from "./i18n.ts";
import type { Errors, FormState } from "./rsvp.ts";
import { rsvpForm } from "./views.ts";

const ADMIN_CSS = `
.topbar{padding:20px max(4vw,16px) 4px}
.topbar .wrap,main{max-width:1100px}
.top{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;font-size:14px;color:var(--muted)}
.brand{display:inline-flex;align-items:center;gap:8px;font-weight:600;color:var(--ink);letter-spacing:.01em}
.brand::before{content:"✦";color:var(--accent)}
.who{padding:6px 12px;border-radius:999px;background:var(--card);border:1px solid var(--line)}
.topbar h1{font-size:clamp(38px,6vw,58px);margin:22px 0 18px}
nav.admin{display:flex;flex-wrap:wrap;gap:2px;padding:4px;border-radius:999px;background:var(--card);border:1px solid var(--line);width:fit-content;max-width:100%;box-shadow:var(--shadow)}
nav.admin a{color:var(--muted);text-decoration:none;font-size:14px;font-weight:600;padding:9px 16px;border-radius:999px}
nav.admin a[aria-current]{background:var(--ink);color:var(--bg)}
@media (hover:hover){nav.admin a:not([aria-current]):hover{color:var(--ink);background:var(--bg)}}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:20px}
.grid .card{margin:0}
.grid{margin-bottom:20px}
.card h2{font-size:clamp(28px,4vw,34px)}
.big{font:400 80px/.9 var(--serif);margin:18px 0 6px;letter-spacing:-.03em}
.sub{color:var(--muted);font-size:14px;margin:0}
.bar{display:flex;gap:3px;height:10px;border-radius:999px;overflow:hidden;background:var(--line);margin:18px 0 10px}
.bar span{display:block;height:100%;border-radius:999px}.bar .c{background:var(--accent)}.bar .u{background:var(--sun)}
.legend{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:13px;color:var(--muted)}
.dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-inline-end:6px}
.dot.c{background:var(--accent)}.dot.u{background:var(--sun)}
.foot{margin-top:16px;padding-top:14px;border-top:1px solid var(--line)}
.warn{color:var(--err);font-weight:600;font-size:14px;margin:10px 0 0}
.rollup{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;font-size:15px;margin:0 0 20px;padding:14px 20px;border-radius:18px;background:radial-gradient(60% 140% at 0% 0%,var(--g1),transparent 70%),var(--card);border:1px solid var(--line)}
form.filters{display:flex;flex-wrap:wrap;gap:12px;align-items:end;margin:0 0 16px;padding:16px;border-radius:20px;background:var(--card);border:1px solid var(--line)}
form.filters label{display:grid;gap:6px;font-size:13px;font-weight:500;color:var(--muted);flex:1 1 160px}
select,input[type=tel],input[type=search],input[type=number]{font:16px/1.4 var(--sans);color:var(--ink);background:var(--field);border:1.5px solid var(--line);border-radius:14px;padding:10px 14px;width:100%;min-height:46px}
select:focus,input[type=tel]:focus,input[type=search]:focus,input[type=number]:focus{border-color:var(--accent);outline:0;box-shadow:0 0 0 4px var(--tint)}
button{font-size:15px;padding:14px 24px;min-height:48px}
form.filters button,.inline-btn{width:auto;min-height:46px;padding:12px 22px;box-shadow:none}
.scroll{overflow-x:auto;background:var(--card);border:1px solid var(--line);border-radius:20px;box-shadow:var(--shadow)}
.card .scroll{border:0;box-shadow:none;border-radius:0}
table{border-collapse:collapse;width:100%;font-size:15px}
th,td{text-align:start;padding:14px 16px;border-bottom:1px solid var(--line);vertical-align:top}
tr:last-child td{border-bottom:0}
th{color:var(--muted);font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.06em}
@media (hover:hover){tbody tr:hover td{background:light-dark(#fdf9f5,#221d1b)}}
td a{font-weight:600;color:var(--ink);text-decoration-color:var(--line);text-decoration-thickness:2px}
@media (hover:hover){td a:hover{text-decoration-color:var(--accent)}}
.chip{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;white-space:nowrap;background:var(--line)}
.chip.responded{background:var(--ok);color:var(--ok-ink)}
.chip.pending{background:light-dark(#fff4d6,#3a2f14);color:light-dark(#8a5a00,#f6c35b)}
.chip.declined{background:transparent;border:1px solid var(--line);color:var(--muted)}
.chip.reconfirm{background:transparent;border:1px solid var(--err);color:var(--err)}
.muted{color:var(--muted)}
.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px}
.row label,.stack-form label{display:grid;gap:6px;font-size:14px;color:var(--muted)}
.stack-form{display:grid;gap:14px}
.seats-table input{max-width:96px}
.links{display:grid;gap:10px;font-size:15px}
.links input{font:13px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace}
.danger{background:transparent;color:var(--err);border:1.5px solid var(--err);box-shadow:none;width:auto}
textarea.copy{font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;min-height:160px}
h3{font:600 17px/1.3 var(--sans);margin:0 0 14px}
@media(max-width:600px){.stack thead{display:none}.stack tr{display:grid;padding:10px 0;border-bottom:1px solid var(--line)}.stack td{border:0;padding:3px 16px}}
`;

export type Shell = { email: string; wedding: AdminWedding; weddings: AdminWedding[]; active: string };

const STATUS_LABEL: Record<string, string> = { pending: "Not answered", responded: "Coming", declined: "Declined", reconfirm: "Needs re-confirm" };

export function eventName(json: string, wedding: AdminWedding): string {
  return pick(json, wedding.default_lang, wedding.default_lang) ?? "Event";
}

function fmt(ts: number, tz: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(
      new Date(ts * 1000),
    );
  } catch {
    return new Date(ts * 1000).toUTCString();
  }
}

export function shell(s: Shell, title: string, body: string, flash?: string): string {
  const links = [
    ["overview", "/admin", "Overview"],
    ["guests", "/admin/guests", "Guests"],
    ["new", "/admin/guests/new", "Add guest"],
    ["caterer", "/admin/caterer.csv", "Caterer export"],
  ]
    .map(([key, href, label]) => `<a href="${href}"${s.active === key ? ' aria-current="page"' : ""}>${label}</a>`)
    .join("");
  return layout(
    "en",
    `${title} · Admin`,
    `<header class="topbar"><div class="wrap">
<div class="top"><span class="brand">rsvpi admin</span><span class="who">${esc(s.email)}</span></div>
<h1>${esc(s.wedding.name)}</h1>
<nav class="admin" aria-label="Admin">${links}</nav></div></header>
<main>${flash ? `<p class="note" role="status">${esc(flash)}</p>` : ""}${body}</main>`,
    ADMIN_CSS,
  );
}

export function messagePage(title: string, text: string): string {
  return layout("en", title, `<div class="hero solo"><div class="wrap"><header class="arch"><h1>${esc(title)}</h1><p>${esc(text)}</p></header></div></div>`, ADMIN_CSS);
}

// ---------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------

export function overviewPage(s: Shell, stats: EventStats[], now: number): string {
  const pct = (n: number, of: number) => (of > 0 ? Math.min(100, (n / of) * 100) : 0);
  const cards = stats.map((e) => {
    const scale = Math.max(e.capacity ?? 0, e.allocated, 1);
    const locked = e.locked_at !== null || now >= e.headcount_lock_at;
    const over = e.capacity !== null && e.allocated > e.capacity;
    return `<section class="card">
<h2>${esc(eventName(e.name_i18n, s.wedding))}</h2>
<p class="sub">${esc(fmt(e.starts_at, s.wedding.timezone))} · ${locked ? "Replies closed" : `Replies close ${esc(fmt(e.headcount_lock_at, s.wedding.timezone))}`}</p>
<p class="big">${e.confirmed}</p>
<p class="sub">confirmed (${e.confirmed_adults} adults, ${e.confirmed_children} children)${e.capacity ? ` of ${e.capacity} capacity` : ""}</p>
<div class="bar" role="img" aria-label="${e.confirmed} confirmed, ${e.unanswered} awaiting reply${e.capacity ? `, capacity ${e.capacity}` : ""}">
<span class="c" style="width:${pct(e.confirmed, scale)}%"></span><span class="u" style="width:${pct(e.unanswered, scale)}%"></span></div>
<div class="legend"><span><i class="dot c"></i>${e.confirmed} confirmed</span><span><i class="dot u"></i>${e.unanswered} Seats awaiting reply</span></div>
${over ? `<p class="warn">${e.allocated} Seats allocated, over the capacity of ${e.capacity}.</p>` : ""}
<p class="sub foot">${e.invitations} invitations · <a href="/admin/guests?event=${esc(e.id)}&amp;status=pending">${e.pending} not answered</a> · ${e.declined} declined · ${e.dietary} with dietary notes</p>
</section>`;
  });

  // Occasions roll up their halls into one catering total (ADR 0001).
  const byOccasion = new Map<string, EventStats[]>();
  for (const e of stats) if (e.occasion_id) byOccasion.set(e.occasion_id, [...(byOccasion.get(e.occasion_id) ?? []), e]);
  const rollups = [...byOccasion.values()]
    .filter((es) => es.length > 1)
    .map(
      (es) =>
        `<p class="rollup"><b>${es.map((e) => esc(eventName(e.name_i18n, s.wedding))).join(" + ")}:</b> ${es.reduce((n, e) => n + e.confirmed, 0)} confirmed, ${es.reduce((n, e) => n + e.unanswered, 0)} Seats awaiting reply</p>`,
    )
    .join("");

  return shell(s, "Overview", `${rollups}<div class="grid">${cards.join("") || "<p>No events yet. Import a wedding config to add some.</p>"}</div>`);
}

// ---------------------------------------------------------------------------
// Guest list
// ---------------------------------------------------------------------------

export type GuestLinks = (g: Guest) => { personal: string; whatsapp: string | null };

export function guestsPage(
  s: Shell,
  all: Guest[],
  shown: Guest[],
  events: EventRow[],
  groups: Array<{ id: string; name: string }>,
  f: GuestFilter,
  links: GuestLinks,
): string {
  const opt = (value: string, label: string, selected?: string) =>
    `<option value="${esc(value)}"${selected === value ? " selected" : ""}>${esc(label)}</option>`;
  const filters = `<form class="filters" method="get" action="/admin/guests">
<label>Search<input type="search" name="q" value="${esc(f.q ?? "")}" placeholder="Name or phone digits"></label>
<label>Event<select name="event">${opt("", "All events", f.event)}${events.map((e) => opt(e.id, eventName(e.name_i18n, s.wedding), f.event)).join("")}</select></label>
<label>Side<select name="group">${opt("", "Both sides", f.group)}${groups.map((g) => opt(g.name, g.name, f.group)).join("")}</select></label>
<label>Reply<select name="status">${opt("", "Any reply", f.status)}${STATUS_FILTERS.map((st) => opt(st, STATUS_LABEL[st], f.status)).join("")}</select></label>
<button type="submit">Filter</button></form>`;

  const head = `<tr><th>Guest</th>${events.map((e) => `<th>${esc(eventName(e.name_i18n, s.wedding))}</th>`).join("")}<th>Send</th></tr>`;
  const rows = shown
    .map((g) => {
      const cells = events
        .map((e) => {
          const i = g.invitations.find((x) => x.eventId === e.id);
          if (!i) return `<td data-l="${esc(eventName(e.name_i18n, s.wedding))}"><span class="muted">–</span></td>`;
          const st = i.needsReconfirm ? "reconfirm" : i.status;
          const count = i.status === "responded" ? `${i.confirmed} of ${i.allocated}` : `${i.allocated}`;
          return `<td data-l="${esc(eventName(e.name_i18n, s.wedding))}"><span class="chip ${st}">${esc(STATUS_LABEL[st])} · ${count}</span>${i.hostGroup ? `<br><span class="muted">${esc(i.hostGroup)}</span>` : ""}</td>`;
        })
        .join("");
      const l = links(g);
      return `<tr><td><a href="/admin/guests/${esc(g.id)}">${esc(g.name)}</a><br><span class="muted">${esc(g.phone ?? "no phone")}</span></td>${cells}
<td>${l.whatsapp ? `<a href="${esc(l.whatsapp)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>` : `<span class="muted">no phone</span>`}</td></tr>`;
    })
    .join("");

  const copyable = shown
    .map((g) => {
      const l = links(g);
      return l.whatsapp ? `${g.name}: ${l.whatsapp}` : `${g.name} (no phone): ${l.personal}`;
    })
    .join("\n");

  return shell(
    s,
    "Guests",
    `${filters}<p class="sub">Showing ${shown.length} of ${all.length} guests.</p>
<div class="scroll"><table class="stack"><thead>${head}</thead><tbody>${rows || `<tr><td colspan="${events.length + 2}">No guests match.</td></tr>`}</tbody></table></div>
${shown.length ? `<details style="margin-top:20px"><summary>Tap-to-send links for these ${shown.length} guests</summary>
<p class="sub">Each WhatsApp link opens a chat with the invitation ready to send from your phone.</p>
<textarea class="copy" readonly>${esc(copyable)}</textarea></details>` : ""}`,
  );
}

// ---------------------------------------------------------------------------
// One guest
// ---------------------------------------------------------------------------

export type GuestPageOpts = {
  links: { personal: string; whatsapp: string | null };
  events: EventRow[];
  groups: Array<{ id: string; name: string }>;
  languages: string[];
  form: { section?: "contact" | "seats" | "rsvp"; error?: string; values?: Record<string, string> };
  rsvp: { state: FormState; errors: Errors };
  now: number;
  flash?: string;
};

function contactFields(o: { languages: string[]; groups: Array<{ id: string; name: string }> }, v: Record<string, string>): string {
  return `<div class="row">
<label>Name<input type="text" name="name" value="${esc(v.name ?? "")}" required maxlength="100"></label>
<label>Phone<input type="tel" name="phone" value="${esc(v.phone ?? "")}" placeholder="+962 79 123 4567" maxlength="30"></label>
<label>Language<select name="lang">${o.languages.map((l) => `<option value="${esc(l)}"${v.lang === l ? " selected" : ""}>${esc(languageName(l))}</option>`).join("")}</select></label>
<label>Side<select name="group"><option value="">None</option>${o.groups.map((g) => `<option value="${esc(g.id)}"${v.group === g.id ? " selected" : ""}>${esc(g.name)}</option>`).join("")}</select></label>
</div>
<label>Notes (only hosts see these)<textarea name="notes" maxlength="500">${esc(v.notes ?? "")}</textarea></label>`;
}

function seatRows(events: EventRow[], wedding: AdminWedding, values: (eventId: string) => { adults: string; children: string }): string {
  return events
    .map((e) => {
      const v = values(e.id);
      const name = esc(eventName(e.name_i18n, wedding));
      return `<tr><td>${name}</td>
<td><input type="number" inputmode="numeric" min="0" max="30" name="a.${esc(e.id)}" value="${esc(v.adults)}" aria-label="${name}: adult Seats"></td>
<td><input type="number" inputmode="numeric" min="0" max="30" name="c.${esc(e.id)}" value="${esc(v.children)}" aria-label="${name}: child Seats"></td></tr>`;
    })
    .join("");
}

const err = (o: GuestPageOpts, section: string) =>
  o.form.section === section && o.form.error ? `<p class="note err" role="alert">${esc(o.form.error)}</p>` : "";

export function guestPage(s: Shell, d: ContactDetail, o: GuestPageOpts): string {
  const c = d.contact;
  const base = `/admin/guests/${encodeURIComponent(c.id)}`;
  const contactValues =
    o.form.section === "contact" && o.form.values
      ? o.form.values
      : { name: c.display_name, phone: c.phone_e164 ?? "", lang: c.preferred_lang, group: d.hostGroupId ?? "", notes: c.host_notes ?? "" };

  const allocation = (eventId: string) => {
    if (o.form.section === "seats" && o.form.values) return { adults: o.form.values[`a.${eventId}`] ?? "", children: o.form.values[`c.${eventId}`] ?? "" };
    const inv = d.data.invitations.find((i) => i.event_id === eventId);
    if (!inv) return { adults: "0", children: "0" };
    const held = d.data.seats.filter(
      (x) => x.invitation_id === inv.id && !(x.status === "released" && (x.released_reason === "host" || x.released_reason === "headcount_lock")),
    );
    return { adults: String(held.filter((x) => x.kind === "adult").length), children: String(held.filter((x) => x.kind === "child").length) };
  };

  const rsvp = d.data.invitations.length
    ? rsvpForm(d.data, { lang: "en", state: o.rsvp.state, errors: o.rsvp.errors, now: o.now, action: `${base}/rsvp`, host: true })
    : `<p class="sub">Not invited to anything yet. Give them Seats above first.</p>`;

  return shell(
    s,
    c.display_name,
    `<p><a href="/admin/guests">← All guests</a></p>
<div class="grid">
<section class="card"><h3>Contact</h3>${err(o, "contact")}
<form class="stack-form" method="post" action="${base}/contact">${contactFields(o, contactValues)}
<button type="submit">Save contact</button></form></section>

<section class="card"><h3>Links</h3><div class="links">
<label>Personal Link<input type="text" readonly value="${esc(o.links.personal)}"></label>
${o.links.whatsapp ? `<a href="${esc(o.links.whatsapp)}" target="_blank" rel="noopener noreferrer">Send invitation on WhatsApp</a>` : `<p class="sub">No phone number, so send the Personal Link another way.</p>`}
<form method="post" action="${base}/rotate"><p class="sub">If the link was shared with the wrong person, replace it. The old link stops working, so send the new one.</p>
<button type="submit" class="danger inline-btn">Replace link</button></form></div></section>
</div>

<section class="card"><h3>Seats per event</h3>${err(o, "seats")}
<form method="post" action="${base}/seats"><div class="scroll"><table class="seats-table"><thead><tr><th>Event</th><th>Adults</th><th>Children</th></tr></thead>
<tbody>${seatRows(o.events, s.wedding, allocation)}</tbody></table></div>
<p class="sub">0 and 0 means not invited. Confirmed Seats can't be removed here: change the reply below first.</p>
<button type="submit" class="inline-btn">Save Seats</button></form></section>

<section class="card"><h3>Reply on their behalf</h3>${err(o, "rsvp")}${rsvp}</section>`,
    o.flash,
  );
}

export function newGuestPage(
  s: Shell,
  o: { events: EventRow[]; groups: Array<{ id: string; name: string }>; languages: string[]; values: Record<string, string>; error?: string },
): string {
  return shell(
    s,
    "Add guest",
    `<section class="card"><h3>Add a guest</h3>${o.error ? `<p class="note err" role="alert">${esc(o.error)}</p>` : ""}
<form class="stack-form" method="post" action="/admin/guests/new">${contactFields(o, o.values)}
<div class="scroll"><table class="seats-table"><thead><tr><th>Event</th><th>Adults</th><th>Children</th></tr></thead>
<tbody>${seatRows(o.events, s.wedding, (id) => ({ adults: o.values[`a.${id}`] ?? "0", children: o.values[`c.${id}`] ?? "0" }))}</tbody></table></div>
<button type="submit">Add guest</button></form></section>`,
  );
}
