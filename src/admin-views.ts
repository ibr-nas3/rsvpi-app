// Admin pages. English only for now; host-written text is shown in the Wedding's default language.

import type { AdminWedding, ContactDetail, EventRow, EventStats } from "./admin-db.ts";
import { STATUS_FILTERS, dietaryLabels, outcome, type CatererSeat, type CateringEvent, type CateringGroup, type Count, type Guest, type GuestFilter } from "./admin-logic.ts";
import {
  DESIGN_LIMITS,
  FONT_PAIRS,
  IMAGE_STYLES,
  ORNAMENTS,
  OPENINGS,
  PALETTES,
  TEMPLATES,
  VERSES,
  applyTemplate,
  designField,
  templateOf,
  themeCss,
  type CardSpec,
  type Design,
} from "./design.ts";
import { ORNAMENT, ORNAMENT_STAR, UI_LANGS, esc, layout } from "./html.ts";
import { dir, languageName, pick, type I18nMap } from "./i18n.ts";
import { PLANS, PLAN_NAMES, capMessage } from "./plans.ts";
import { purgeDate } from "./purge.ts";
import { REPLY_WINDOWS, RESERVE_MAX_SEATS, freeSeats, replyByFor, reservePrompt, type ReserveEntry } from "./reserve.ts";
import type { Errors, FormState } from "./rsvp.ts";
import { rsvpForm } from "./views.ts";

// The admin is a working tool: minimal, sans-serif throughout, same ivory/ink/gold palette as the guest pages.
const ADMIN_CSS = `
body{font-size:15px}
h1,h2,h3,.big{font-family:var(--sans);font-weight:600;letter-spacing:-.02em}
.topbar{padding:18px max(4vw,16px) 0;border-bottom:1px solid var(--line);background:var(--card)}
.topbar .wrap,main{max-width:1120px}
main{padding-top:32px}
.top{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;font-size:13px;color:var(--muted)}
.brand{display:inline-flex;align-items:center;gap:0;color:var(--ink);text-decoration:none;font-weight:800;font-size:15px;letter-spacing:.08em}
.brand span{color:var(--gold)}
.brand::before{content:"";width:18px;height:18px;margin-inline-end:10px;border-radius:50%;border:1.5px solid var(--ink);box-shadow:inset 0 0 0 3px var(--card),inset 0 0 0 9px var(--gold)}
.who{color:var(--muted)}
.topbar h1{font-size:clamp(24px,3vw,30px);line-height:1.2;margin:22px 0 14px}
nav.admin{display:flex;flex-wrap:wrap;gap:24px;margin-bottom:-1px}
nav.admin a{color:var(--muted);text-decoration:none;font-size:14px;font-weight:500;padding:12px 0;border-bottom:2px solid transparent}
nav.admin a[aria-current]{color:var(--ink);border-color:var(--ink)}
@media (hover:hover){nav.admin a:not([aria-current]):hover{color:var(--ink)}}
.card{text-align:start;border-radius:10px;box-shadow:none;padding:24px}
.card :is(h2,.meta,p){text-align:start}
.card > p:not(.meta,.deadline,.note){margin:14px 0 0}
.card h2{font-size:18px;line-height:1.3;margin:0 0 6px}
.meta b{display:inline;font-size:inherit;letter-spacing:0;text-transform:none;font-weight:600}
.card > fieldset:first-of-type{border-top:0;padding-top:0;margin-top:20px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px;margin-bottom:16px}
.grid .card{margin:0}
.big{font-size:56px;line-height:1;letter-spacing:-.04em;margin:20px 0 4px}
.sub{color:var(--muted);font-size:13px;margin:0}
.bar{display:flex;gap:2px;height:6px;border-radius:999px;overflow:hidden;background:var(--line);margin:18px 0 10px}
.bar span{display:block;height:100%}.bar .c{background:var(--ink)}.bar .u{background:var(--gold)}
.legend{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:12px;color:var(--muted)}
.dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-inline-end:6px}.dot.c{background:var(--ink)}.dot.u{background:var(--gold)}
.foot{margin-top:16px;padding-top:14px;border-top:1px solid var(--line)}
.warn{color:var(--err);font-weight:600;font-size:13px;margin:10px 0 0}
.rollup{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;font-size:14px;margin:0 0 16px;padding:14px 18px;border-radius:10px;background:var(--tint);color:var(--tint-ink)}
.rollup b{color:var(--ink)}
form.filters{display:flex;flex-wrap:wrap;gap:12px;align-items:end;margin:0 0 16px}
form.filters label{display:grid;gap:6px;font-size:12px;font-weight:500;color:var(--muted);flex:1 1 160px}
select,input[type=tel],input[type=search],input[type=number],input[type=text],textarea{font:15px/1.4 var(--sans);color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px 12px;width:100%;min-height:42px}
select:focus,input:focus,textarea:focus{border-color:var(--ink);outline:0;box-shadow:0 0 0 3px var(--tint)}
button{font-size:14px;letter-spacing:0;text-transform:none;border-radius:8px;padding:12px 20px;min-height:44px}
form.filters button,.inline-btn,.danger{width:auto}
.scroll{overflow-x:auto;background:var(--card);border:1px solid var(--line);border-radius:10px}
.card .scroll{border:0;border-radius:0}
table{border-collapse:collapse;width:100%;font-size:14px}
th,td{text-align:start;padding:12px 16px;border-bottom:1px solid var(--line);vertical-align:top}
tr:last-child td{border-bottom:0}
th{color:var(--muted);font-size:12px;font-weight:500}
@media (hover:hover){tbody tr:hover td{background:var(--field)}}
td a{font-weight:600;color:var(--ink);text-decoration:none}
td a.send{color:var(--accent);font-weight:500;text-decoration:underline;text-decoration-color:var(--gold)}
@media (hover:hover){td a:hover{text-decoration:underline;text-decoration-color:var(--gold)}}
.chip{display:inline-flex;align-items:center;padding:3px 8px;border-radius:6px;font-size:12px;font-weight:500;white-space:nowrap;background:var(--line)}
.chip.responded{background:var(--ok);color:var(--ok-ink)}
.chip.pending{background:var(--tint);color:var(--tint-ink)}
.chip.declined{background:transparent;border:1px solid var(--line);color:var(--muted)}
.chip.reconfirm{background:transparent;border:1px solid var(--err);color:var(--err)}
.muted{color:var(--muted)}
.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px}
.row label,.stack-form label{display:grid;gap:6px;font-size:13px;color:var(--muted)}
.stack-form{display:grid;gap:14px}
.seats-table input{max-width:96px}
.links{display:grid;gap:10px;font-size:14px}
.links input{font:13px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace}
.danger{background:transparent;color:var(--err);border:1px solid var(--err)}
textarea.copy{font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;min-height:160px}
h3{font-size:15px;line-height:1.3;margin:0 0 14px}
.card .card{box-shadow:none;padding:20px}
.design h3{margin:22px 0 10px;font-size:13px;color:var(--muted);font-weight:500}
.opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px}
.opt{display:grid;gap:10px;align-content:start;border:1px solid var(--line);border-radius:10px;padding:14px;cursor:pointer;background:var(--card)}
.opt:has(:checked){border-color:var(--ink);box-shadow:0 0 0 1px var(--ink)}
.opt-h{display:flex;align-items:center;gap:10px;font-weight:500}
.swatch{display:flex;height:30px;border-radius:6px;overflow:hidden;border:1px solid var(--line)}.swatch i{flex:1}
.font-sample{font-size:26px;line-height:1.2;color:var(--ink)}
.actions{display:flex;flex-wrap:wrap;gap:10px;margin:8px 0 10px}.actions button{width:auto}
.current-image{display:flex;flex-wrap:wrap;gap:16px;align-items:end;margin:8px 0 16px}.current-image img{max-height:220px;max-width:100%;border-radius:6px;border:1px solid var(--line)}
.upload{display:flex;flex-wrap:wrap;gap:12px;align-items:end}.upload label{display:grid;gap:6px;font-size:13px;color:var(--muted)}
input[type=file]{font:14px var(--sans);color:var(--ink)}
.cards{display:grid;grid-template-columns:3fr 1fr;gap:16px;align-items:start;margin:12px 0}
.cards figure{margin:0}.cards canvas{width:100%;height:auto;border:1px solid var(--line);border-radius:6px;background:var(--field)}
.cards figcaption{font-size:12px;color:var(--muted);margin-top:6px}
form.inline{display:inline}button.linkish{background:none;border:0;padding:0;min-height:0;color:var(--accent);text-decoration:underline;font:inherit;width:auto;cursor:pointer}
.tpls{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:16px;margin-top:12px}
.tpl{border:1px solid var(--line);border-radius:8px;overflow:hidden;background:#fff;display:flex;flex-direction:column}
.tpl.in-use{border-color:var(--ink);box-shadow:0 0 0 1px var(--ink)}
.tpl-face{background:var(--bg);margin:12px;padding:18px 10px;min-height:150px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;color:var(--ink);background-clip:padding-box}
.tpl-orn{display:block;width:88px;height:10px;background:var(--gold);-webkit-mask:${ORNAMENT} center/contain no-repeat;mask:${ORNAMENT} center/contain no-repeat}
.tpl.orn-star .tpl-orn{height:11px;-webkit-mask-image:${ORNAMENT_STAR};mask-image:${ORNAMENT_STAR}}
.tpl.orn-none .tpl-orn,.tpl.orn-arch .tpl-orn:last-child,.tpl.orn-frame .tpl-orn{display:none}
.tpl.orn-arch .tpl-face{border:1px solid var(--gold);border-radius:120px 120px 3px 3px;padding-top:34px}
.tpl.orn-frame .tpl-face{border:1px solid var(--gold);outline:.5px solid var(--gold);outline-offset:-5px}
.tpl-mono{font-family:var(--serif);font-weight:var(--serif-weight);font-size:24px;letter-spacing:.1em;color:var(--accent)}
.tpl-title{font-family:var(--serif);font-weight:var(--serif-weight);font-size:19px;line-height:1.1}
.tpl-ar{font-family:var(--serif-ar);font-weight:var(--serif-ar-weight);font-size:17px;line-height:1.3}
.tpl-meta{padding:0 14px 14px;display:flex;flex-direction:column;gap:4px;flex:1}
.tpl-meta h3{margin:0;font-size:15px;color:var(--ink);text-transform:none;letter-spacing:0}
.tpl-meta p{margin:0;font-size:13px;color:var(--muted);flex:1}
.tpl-actions{display:flex;align-items:center;gap:14px;margin-top:10px}
.tpl-actions button{min-height:36px;padding:6px 16px;width:auto}.tpl-actions button:disabled{opacity:.45;cursor:default}
.tpl-actions a{font-size:13px;color:var(--ink)}
.prompt{margin:12px 0 0;padding:10px 12px;border-radius:6px;background:#f7f1e6;border:1px solid #e7d9bf;font-size:14px}.prompt a{font-weight:600;color:var(--ink)}
.inline-form{display:inline-flex;gap:8px;align-items:center;margin-inline-end:12px}.inline-form select{min-height:36px;width:auto}
.actions-cell{white-space:nowrap}.warn-chip{background:#fbeaea;color:#8a2c2c}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
label.check{display:flex;gap:10px;align-items:center;font-size:14px}label.check input{width:auto;min-height:0}
table.numbers{table-layout:fixed;min-width:620px}table.numbers th:first-child{width:28%}table.numbers td:not(:first-child),table.numbers th:not(:first-child){text-align:end}tr.total td{font-weight:600;border-top:2px solid var(--line)}
form.seating{margin-top:14px}form.seating label{display:flex;gap:10px;align-items:center;font-size:14px}
a.button{display:inline-flex;align-items:center;min-height:40px;padding:8px 18px;border-radius:6px;background:var(--ink);color:#fff;text-decoration:none;font-weight:600;font-size:14px;margin-inline-end:10px}
.measure{margin-top:12px;font-size:14px}.measure p{margin:0 0 6px}.attended label{display:flex;gap:8px;align-items:center}.attended input{width:90px;min-height:36px}
.retention{margin:0 0 16px;font-size:14px}.retention a{color:var(--ink);font-weight:600}form.filters a.download{align-self:center;font-size:14px;color:var(--ink)}
button.secondary{background:transparent;color:var(--ink);border:1px solid var(--ink)}
.signin{max-width:420px;margin:0 auto;text-align:center}.signin .brand{margin-bottom:28px}.signin h1{font-size:24px;margin:0 0 8px}.signin p{color:var(--muted);margin:0}
@media(max-width:600px){.stack thead{display:none}.stack tr{display:grid;padding:10px 0;border-bottom:1px solid var(--line)}.stack td{border:0;padding:3px 16px}}
`;

export type Shell = { email: string; wedding: AdminWedding; weddings: AdminWedding[]; active: string };

const STATUS_LABEL: Record<string, string> = { pending: "Not answered", responded: "Coming", declined: "Declined", reconfirm: "Needs re-confirm" };

export function eventName(json: string, wedding: AdminWedding): string {
  return pick(json, wedding.default_lang, wedding.default_lang) ?? "Event";
}

function fmtDay(ts: number, tz: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone: tz, day: "numeric", month: "long", year: "numeric" }).format(new Date(ts * 1000));
  } catch {
    return new Date(ts * 1000).toISOString().slice(0, 10);
  }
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
    ["reserve", "/admin/reserve", "Reserve list"],
    ["design", "/admin/design", "Design"],
    ["caterer", "/admin/caterer", "Caterer"],
  ]
    .map(([key, href, label]) => `<a href="${href}"${s.active === key ? ' aria-current="page"' : ""}>${label}</a>`)
    .join("");
  return layout(
    "en",
    `${title} · RSVP-I`,
    `<header class="topbar"><div class="wrap">
<div class="top"><a class="brand" href="/admin" aria-label="RSVP-I">RSVP<span>-I</span></a><span class="who">${esc(s.email)}</span></div>
<h1>${esc(s.wedding.name)}</h1>
<nav class="admin" aria-label="Admin">${links}</nav></div></header>
<main>${flash ? `<p class="note" role="status">${esc(flash)}</p>` : ""}${body}</main>`,
    ADMIN_CSS,
  );
}

export function messagePage(title: string, text: string): string {
  return layout(
    "en",
    `${title} · RSVP-I`,
    `<main class="solo"><div class="card signin"><span class="brand">RSVP<span>-I</span></span><h1>${esc(title)}</h1><p>${esc(text)}</p></div></main>`,
    ADMIN_CSS,
  );
}

// ---------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------

/** The Wedding's plan and how much of its household cap is used; a warning from 90%. */
function planLine(w: AdminWedding, households: number): string {
  const cap = PLANS[w.plan].households;
  const text = `${PLAN_NAMES[w.plan]} plan: ${households.toLocaleString("en")} of ${cap.toLocaleString("en")} households.`;
  if (households >= cap) return `<p class="warn plan">${esc(capMessage(w.plan))}</p>`;
  return `<p class="${households >= cap * 0.9 ? "warn" : "sub"} plan">${esc(text)}${households >= cap * 0.9 ? " You're close to the limit." : ""}</p>`;
}

export function overviewPage(
  s: Shell,
  stats: EventStats[],
  now: number,
  waiting: Map<string, number> = new Map(),
  flash?: string,
  households?: number,
): string {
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
${replyByFor(e, now, 3) && reservePrompt(e, waiting.get(e.id) ?? 0) ? `<p class="prompt">${seatsFreed(e)} · ${waiting.get(e.id)} on your Reserve List. <a href="/admin/reserve#ev-${esc(e.id)}">Invite from the Reserve List</a></p>` : ""}
${afterwards(e, now)}
<p class="sub foot">${e.invitations} invitations · <a href="/admin/guests?event=${esc(e.id)}&amp;status=pending">${e.pending} ${locked ? "never answered" : "not answered"}</a> · ${e.declined} declined · ${e.dietary} with dietary notes</p>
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

  const purge = purgeDate(stats);
  const soon = purge !== null && purge - now < 14 * 86400;
  const retention =
    purge === null
      ? ""
      : `<p class="${soon ? "warn" : "sub"} retention">Guests' details are deleted on ${esc(fmtDay(purge, s.wedding.timezone))}, 30 days after your last Event. Before then, keep what you need: <a href="/admin/guests.csv">guest list (CSV)</a> · <a href="/admin/caterer.csv">caterer (CSV)</a>.</p>`;
  const plan = households === undefined ? "" : planLine(s.wedding, households);
  return shell(s, "Overview", `${plan}${retention}${rollups}<div class="grid">${cards.join("") || "<p>No events yet. Import a wedding config to add some.</p>"}</div>`, flash);
}

const percent = (x: number) => `${Math.round(x * 100)}%`;

/** What the lock released, and after the Event how many came, measured against the Confirmed headcount. */
function afterwards(e: EventStats, now: number): string {
  const o = outcome(e);
  const lines: string[] = [];
  if (e.locked_at !== null && o.releasedShare !== null) {
    lines.push(`The lock released ${e.released_at_lock} unanswered Seat${e.released_at_lock === 1 ? "" : "s"} (${percent(o.releasedShare)} of those offered).`);
  }
  if (o.noShows !== null) {
    lines.push(
      `${e.attended} came of ${e.confirmed} confirmed: ${o.noShows} no-show${o.noShows === 1 ? "" : "s"}${o.noShowShare !== null ? ` (${percent(o.noShowShare)})` : ""}${o.extra ? `, ${o.extra} more than confirmed` : ""}.`,
    );
  }
  const form =
    now >= e.starts_at
      ? `<form method="post" action="/admin/events/${esc(e.id)}/attended" class="inline-form attended"><label>How many came?<input type="number" name="attended" min="0" max="100000" inputmode="numeric" value="${e.attended ?? ""}"></label><button type="submit" class="inline-btn secondary">Save</button></form>`
      : "";
  return lines.length || form ? `<div class="measure">${lines.map((l) => `<p>${esc(l)}</p>`).join("")}${form}</div>` : "";
}

function seatsFreed(e: EventStats): string {
  const free = freeSeats(e);
  return free === null ? `${e.released_at_lock} Seats released at the lock` : `${free} Seat${free === 1 ? "" : "s"} free`;
}

// ---------------------------------------------------------------------------
// Caterer
// ---------------------------------------------------------------------------

export function catererPage(s: Shell, o: { groups: CateringGroup[]; events: CateringEvent[]; seats: CatererSeat[] }, flash?: string): string {
  const cells = (c: Count) => `<td>${c.adults}</td><td>${c.children}</td><td>${c.infants}</td><td><b>${c.meals}</b></td><td>${c.late || ""}</td>`;
  const head = `<thead><tr><th>Place</th><th>Adults</th><th>Children</th><th>Lap infants <span class="muted">no meal</span></th><th>Meals</th><th>Changed after lock</th></tr></thead>`;
  const cards = o.groups.map((g) => {
    const rows = g.places.map((p) => `<tr><td>${esc(p.name)}</td>${cells(p)}</tr>`).join("");
    const total = g.places.length > 1 ? `<tr class="total"><td>Total</td>${cells(g.total)}</tr>` : "";
    const halls = o.events.filter((e) => e.occasionId === g.id);
    const current = g.seating.kind === "hall" ? g.seating.eventId : g.seating.kind;
    const opt = (v: string, label: string) => `<option value="${esc(v)}"${v === current ? " selected" : ""}>${esc(label)}</option>`;
    const seating = g.occasion
      ? `<form method="post" action="/admin/caterer/seating" class="inline-form seating"><input type="hidden" name="occasion" value="${esc(g.id)}">
<label>Children sit<select name="children">${opt("own", "With their own family's hall")}${halls.map((h) => opt(h.id, `All in ${h.name}`)).join("")}${opt("separate", "In a children's area of their own")}</select></label>
<button type="submit" class="inline-btn secondary">Save</button></form>`
      : "";
    return `<section class="card"><h2>${esc(g.name)}</h2>
<div class="scroll"><table class="numbers">${head}<tbody>${rows}${total}</tbody></table></div>${seating}</section>`;
  });
  const notes = o.seats.filter((x) => x.dietaryFlags || x.dietaryNote);
  const dietary = `<section class="card"><h2>Dietary notes</h2>${
    notes.length
      ? `<div class="scroll"><table><thead><tr><th>Event</th><th>Attendee</th><th>Needs</th><th>Notes</th></tr></thead><tbody>${notes
          .map((n) => `<tr><td>${esc(n.eventName)}</td><td>${esc(n.attendeeName ?? "")}</td><td>${esc(dietaryLabels(n.dietaryFlags).join(", "))}</td><td>${esc(n.dietaryNote ?? "")}${n.changedAfterLock ? ` <span class="chip">after lock</span>` : ""}</td></tr>`)
          .join("")}</tbody></table></div>`
      : `<p class="muted">None yet. Guests add them, with consent, when they reply.</p>`
  }</section>`;
  const top = `<section class="card"><h2>For the caterer</h2>
<p class="sub">Confirmed people by where they sit, and meals. Lap infants sit on a lap and need no meal. "Changed after lock" counts replies you changed after the Headcount Lock.</p>
<p><a class="button" href="/admin/caterer.csv">Download CSV</a> <span class="muted">No phone numbers or guest details; only the names of Attendees with dietary notes.</span></p></section>`;
  return shell(s, "Caterer", top + cards.join("") + dietary, flash);
}

// ---------------------------------------------------------------------------
// Reserve List
// ---------------------------------------------------------------------------

const seatWords = (a: number, c: number) =>
  [a ? `${a} adult${a === 1 ? "" : "s"}` : "", c ? `${c} child${c === 1 ? "" : "ren"}` : ""].filter(Boolean).join(", ") || "no Seats";

export function reservePage(
  s: Shell,
  o: { stats: EventStats[]; entries: ReserveEntry[]; contacts: Array<{ id: string; name: string; invitedTo: string[] }>; now: number; error?: string },
  flash?: string,
): string {
  const cards = o.stats.map((e) => {
    const mine = o.entries.filter((r) => r.event_id === e.id);
    const free = freeSeats(e);
    const locked = e.locked_at !== null || o.now >= e.headcount_lock_at;
    const facts = [
      free === null ? "no capacity set" : `${free} of ${e.capacity} Seats free`,
      e.released_at_lock ? `${e.released_at_lock} released at the lock` : "",
      locked ? "replies closed: invitations from here get their own reply window" : `replies close ${fmt(e.headcount_lock_at, s.wedding.timezone)}`,
    ].filter(Boolean);
    const rows = mine
      .map((r, i) => {
        const deadline = replyByFor(e, o.now, 3);
        const needs = r.adults + r.children;
        const invite = !deadline
          ? `<span class="muted">Too late to invite</span>`
          : `<form method="post" action="/admin/reserve/${esc(r.id)}/invite" class="inline-form">${
              deadline.replyBy === null
                ? ""
                : `<select name="days" aria-label="Reply within">${REPLY_WINDOWS.map((d) => `<option value="${d}"${d === 3 ? " selected" : ""}>Reply within ${d} days</option>`).join("")}</select>`
            }<button type="submit" class="inline-btn">Invite</button></form>`;
        return `<tr><td>${i + 1}</td><td><a href="/admin/guests/${esc(r.contact_id)}">${esc(r.display_name)}</a>${r.note ? `<br><span class="muted">${esc(r.note)}</span>` : ""}</td>
<td>${seatWords(r.adults, r.children)}${free !== null && needs > free ? ` <span class="chip warn-chip">only ${free} free</span>` : ""}</td>
<td class="actions-cell">${invite}<form method="post" action="/admin/reserve/${esc(r.id)}/remove" class="inline-form"><button type="submit" class="linkish">Remove</button></form></td></tr>`;
      })
      .join("");
    return `<section class="card" id="ev-${esc(e.id)}"><h2>${esc(eventName(e.name_i18n, s.wedding))}</h2>
<p class="sub">${esc(facts.join(" · "))}</p>
${mine.length ? `<div class="scroll"><table><thead><tr><th>#</th><th>Guest</th><th>Seats</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="muted">No one on this Reserve List.</p>`}
</section>`;
  });
  const opt = (v: string, label: string) => `<option value="${esc(v)}">${esc(label)}</option>`;
  const add = `<section class="card"><h2>Add to a Reserve List</h2>
<p class="sub">People you'd invite if Seats free up. Guests never see this list. New person? <a href="/admin/guests/new">Add them as a guest</a> and tick "Put them on the Reserve List".</p>
${o.error ? `<p class="note err" role="alert">${esc(o.error)}</p>` : ""}
<form method="post" action="/admin/reserve/add" class="stack-form">
<div class="row"><label>Guest<select name="contact" required>${opt("", "Choose a guest")}${o.contacts.map((c) => opt(c.id, c.name)).join("")}</select></label>
<label>Event<select name="event" required>${o.stats.map((e) => opt(e.id, eventName(e.name_i18n, s.wedding))).join("")}</select></label></div>
<div class="row"><label>Adults<input type="number" name="adults" min="0" max="${RESERVE_MAX_SEATS}" value="1" inputmode="numeric"></label>
<label>Children<input type="number" name="children" min="0" max="${RESERVE_MAX_SEATS}" value="0" inputmode="numeric"></label>
<label>Order <span class="muted">lower is invited first</span><input type="number" name="priority" min="0" max="999" value="0" inputmode="numeric"></label></div>
<label>Note <span class="muted">optional, only you see it</span><input type="text" name="note" maxlength="200"></label>
<button type="submit">Add to Reserve List</button></form></section>`;
  return shell(s, "Reserve list", `${cards.join("")}${add}`, flash);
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
<button type="submit">Filter</button>
<button type="submit" formaction="/admin/print" formtarget="_blank" class="secondary">Print invitations</button>
<a href="/admin/guests.csv" class="download">Download guest list (CSV)</a></form>`;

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
<td>${l.whatsapp ? `<a class="send" href="${esc(l.whatsapp)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>` : `<span class="muted">no phone</span>`}</td></tr>`;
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
<label class="check"><input type="checkbox" name="reserve" value="1"${o.values.reserve ? " checked" : ""}> Put them on the Reserve List with these Seats instead of inviting them now</label>
<button type="submit">Add guest</button></form></section>`,
  );
}

// ---------------------------------------------------------------------------
// Design
// ---------------------------------------------------------------------------

export type DesignPageOpts = {
  design: Design;
  greeting: I18nMap;
  languages: string[];
  errors: Record<string, string>;
  /** Whether image uploads are available (the R2 bucket is bound). */
  uploads: boolean;
  /** What the Invite Card is drawn from, as saved (not the unsaved form). */
  card: CardSpec;
};

export function designPage(s: Shell, o: DesignPageOpts, flash?: string): string {
  const { design: d, errors } = o;
  const err = (name: string) => (errors[name] ? `<p class="err-text">${esc(errors[name])}</p>` : "");
  const radio = (name: string, value: string, current: string, inner: string) =>
    `<label class="opt"><span class="opt-h"><input type="radio" name="${name}" value="${esc(value)}"${value === current ? " checked" : ""}> ${inner}</span></label>`;
  const select = (name: string, options: Record<string, string>, current: string) =>
    `<select name="${name}">${Object.entries(options)
      .map(([v, label]) => `<option value="${esc(v)}"${v === current ? " selected" : ""}>${esc(label)}</option>`)
      .join("")}</select>`;
  const perLang = (label: string, field: (l: string) => string, map: I18nMap, rows = 2, hint = "") =>
    o.languages
      .map(
        (l, i) =>
          `<label>${esc(label)} · ${esc(languageName(l))}${hint && i === 0 ? ` <span class="muted">${esc(hint)}</span>` : ""}<textarea name="${field(l)}" rows="${rows}" lang="${esc(l)}" dir="${dir(l)}">${esc(map[l]?.text ?? "")}</textarea></label>${err(field(l))}`,
      )
      .join("");

  const palettes = Object.entries(PALETTES)
    .map(([key, p]) =>
      radio(
        designField.palette,
        key,
        d.palette,
        `${esc(p.label)}</span><span class="swatch">${[p.t.bg, p.t.card, p.t.gold, p.t.accent, p.t.ink].map((c) => `<i style="background:${c}"></i>`).join("")}`,
      ),
    )
    .join("");
  const fonts = Object.entries(FONT_PAIRS)
    .map(([key, f]) =>
      radio(
        designField.fonts,
        key,
        d.fonts,
        `${esc(f.label)}</span><span class="font-sample" style="font-family:${esc(f.serif)};font-weight:${f.weight}">Assalamu alaikum</span><span class="font-sample" lang="ar" dir="rtl" style="font-family:${esc(f.arabic)};font-weight:${f.arabicWeight}">السلام عليكم`,
      ),
    )
    .join("");
  const ornaments = Object.entries(ORNAMENTS)
    .map(([key, label]) => radio(designField.ornament, key, d.ornament, esc(label)))
    .join("");

  // Template gallery: each tile is drawn with that Template's own colours, fonts and ornament.
  const inUse = templateOf(d);
  const sample = d.monogram || "A & S";
  const tiles = Object.entries(TEMPLATES)
    .map(([key, tpl]) => {
      const look = applyTemplate(d, key as keyof typeof TEMPLATES);
      return `<article class="tpl tpl-${key} orn-${tpl.ornament}${key === inUse ? " in-use" : ""}">
<style>${themeCss(look, `.tpl-${key}`)}</style>
<div class="tpl-face"><span class="tpl-orn"></span><span class="tpl-mono">${esc(sample)}</span><span class="tpl-title">Assalamu alaikum</span><span class="tpl-ar" lang="ar" dir="rtl">السلام عليكم</span><span class="tpl-orn"></span></div>
<div class="tpl-meta"><h3>${esc(tpl.label)}${key === inUse ? ` <span class="chip">In use</span>` : ""}</h3><p>${esc(tpl.blurb)}</p>
<div class="tpl-actions"><form method="post" action="/admin/design/template"><input type="hidden" name="template" value="${key}"><button type="submit"${key === inUse ? " disabled" : ""}>${key === inUse ? "Chosen" : "Use this"}</button></form>
<a href="/admin/design/preview?template=${key}" target="_blank" rel="noopener">Preview</a></div></div>
</article>`;
    })
    .join("");
  const gallery = `<section class="card"><h2>Templates</h2>
<p class="sub">Start from a ready-made look, then adjust anything below. Your wording, monogram and image stay when you switch.</p>
<div class="tpls">${tiles}</div></section>`;

  const langs = `<section class="card"><h2>Languages</h2>
<p class="sub">Guests can switch between these. Each guest first sees their own language if it's here, otherwise the main language. Wording below is written per language.</p>
<form method="post" action="/admin/design/languages" class="stack-form">
<div class="opts">${UI_LANGS.map((l) => `<label class="opt"><span class="opt-h"><input type="checkbox" name="languages" value="${l}"${o.languages.includes(l) ? " checked" : ""}> <span lang="${l}">${esc(languageName(l))}</span>${l === "en" ? "" : ` <span class="muted">${esc(new Intl.DisplayNames(["en"], { type: "language" }).of(l) ?? l)}</span>`}</span></label>`).join("")}</div>
<label>Main language<select name="default">${UI_LANGS.map((l) => `<option value="${l}"${l === s.wedding.default_lang ? " selected" : ""}>${esc(languageName(l))}</option>`).join("")}</select></label>
<p class="muted">Urdu, Malay, Turkish and French were drafted by machine. Ask a native speaker to read a guest page before you send invitations.</p>
<button type="submit" class="inline-btn secondary">Save languages</button></form></section>`;

  const body = `${gallery}${langs}<form method="post" action="/admin/design" class="design" novalidate>
<section class="card"><h2>Theme</h2>
<p class="sub">How every guest's page looks. All combinations are tested in English and Arabic.</p>
<h3>Colours</h3><div class="opts">${palettes}</div>
<h3>Fonts</h3><div class="opts">${fonts}</div>
<h3>Ornament</h3><div class="opts">${ornaments}</div>
<div class="row"><label>Monogram <span class="muted">optional, e.g. A &amp; S</span><input type="text" name="${designField.monogram}" value="${esc(d.monogram)}" maxlength="${DESIGN_LIMITS.monogram}"></label></div>${err(designField.monogram)}
${d.image ? `<h3>Image shows as</h3><div class="opts">${Object.entries(IMAGE_STYLES).map(([key, label]) => radio(designField.imageStyle, key, d.imageStyle, esc(label))).join("")}</div>` : ""}
</section>

<section class="card"><h2>Wording</h2>
<p class="sub">Shown above every guest's Events, in each guest's language. Leave a box empty to skip that line.</p>
<div class="stack-form">
<label>Opening ${select(designField.opening, OPENINGS, d.opening)}</label>
<details${d.opening === "custom" ? " open" : ""}><summary>Your own opening</summary><div class="stack-form">${perLang("Opening", designField.openingCustom, d.openingCustom, 1)}</div></details>
${perLang("Who invites", designField.hosts, d.hosts, 2, "e.g. Together with their families, Ahmad and Sara invite you to celebrate their nikah and walimah.")}
${perLang("Greeting", designField.greeting, o.greeting, 3)}
<label>Verse or du'a ${select(designField.verse, VERSES, d.verse)}</label>
<details${d.verse === "custom" ? " open" : ""}><summary>Your own verse or du'a</summary><div class="stack-form">${perLang("Verse or du'a", designField.verseCustom, d.verseCustom, 3)}</div></details>
</div></section>

<div class="actions">
<button type="submit" formaction="/admin/design/preview" formmethod="get" formtarget="_blank" class="secondary">Preview in a new tab</button>
<button type="submit">Save design</button>
</div>
<p class="sub">Preview shows a made-up guest invited to every Event, with your unsaved changes. Guests see a change as soon as you save.</p>
</form>`;
  const image = `<section class="card"><h2>Image</h2>
<p class="sub">Your own designed card, a photo, or a monogram image, shown at the top of every guest's page. JPEG, PNG or WebP, up to 2 MB.</p>
${d.image ? `<div class="current-image"><img src="/media/${esc(d.image.key)}" alt="Current image"><form method="post" action="/admin/design/image/remove"><button type="submit" class="danger">Remove image</button></form></div>` : ""}
${o.uploads
    ? `<form method="post" action="/admin/design/image" enctype="multipart/form-data" class="upload"><label>${d.image ? "Replace with" : "Upload"}<input type="file" name="image" accept="image/jpeg,image/png,image/webp" required></label><button type="submit" class="inline-btn">Upload</button></form>${errors.image ? `<p class="err-text">${esc(errors.image)}</p>` : ""}`
    : `<p class="note">Image uploads aren't switched on for this site yet.</p>`}
</section>`;
  // JSON inside <script> must not be able to close the tag.
  const spec = JSON.stringify(o.card).replace(/</g, "\\u003c");
  const card = `<section class="card"><h2>Invite card</h2>
<p class="sub">Drawn from your saved Design. It never names a guest. Use it as the picture under every WhatsApp invitation, or download it to share.</p>
<div class="cards"><figure><canvas data-size="preview" width="1200" height="630" aria-label="Invite card, link preview size"></canvas><figcaption>Link preview · 1200 × 630</figcaption></figure>
<figure class="story"><canvas data-size="story" width="1080" height="1920" aria-label="Invite card, story size"></canvas><figcaption>Story · 1080 × 1920</figcaption></figure></div>
<div class="actions">
${o.uploads ? `<button type="button" id="card-use">${d.card ? "Update link preview" : "Use as link preview"}</button>` : ""}
<button type="button" class="secondary" data-download="preview">Download preview size</button>
<button type="button" class="secondary" data-download="story">Download story size</button>
</div>
${d.card ? `<p class="sub">Guests' link previews show the saved card. <form method="post" action="/admin/design/card/remove" class="inline"><button type="submit" class="linkish">Stop using it</button></form></p>` : `<p class="sub">No link preview yet: WhatsApp shows the link without a picture.</p>`}
<script type="application/json" id="card-spec">${spec}</script>
<script src="/admin/design/card.js" defer></script>
</section>`;
  // The upload is its own form (multipart), after the Theme/Wording form.
  return shell(s, "Design", body + image + card, flash);
}
