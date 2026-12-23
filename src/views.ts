// The Personal Link page. No client JavaScript: show/hide uses CSS :has(), so the page works without it.

import type { PersonalData } from "./db.ts";
import { openingLine, parseDesign, themeCss, verseLines, type Design } from "./design.ts";
import { esc, layout, multiline } from "./html.ts";
import { RETENTION_DAYS } from "./purge.ts";
import { dir, languageName, pick, pickMap, t, type StringKey } from "./i18n.ts";
import { DIETARY_FLAGS, LIMITS, field, isOpen, orderedSeats, visibleSeats, type Errors, type FormState, type SeatRow } from "./rsvp.ts";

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

function fmtDay(ts: number, lang: string, tz: string): string {
  try {
    return new Intl.DateTimeFormat(lang, { timeZone: tz, day: "numeric", month: "long", year: "numeric" }).format(new Date(ts * 1000));
  } catch {
    return new Date(ts * 1000).toISOString().slice(0, 10);
  }
}

type PageOpts = {
  lang: string;
  languages: string[];
  token: string;
  state: FormState;
  errors: Errors;
  saved: boolean;
  now: number;
  /** Overrides the Wedding's stored Design (the admin's preview of unsaved changes). */
  design?: Design;
  /** Where the language links and the form point; defaults to the Personal Link. */
  base?: string;
  /** This site's origin, for the absolute link-preview image URL. */
  origin?: string;
};

export function personalPage(d: PersonalData, o: PageOpts): string {
  const { lang, errors, state, now } = o;
  const fb = d.wedding.default_lang;
  const tz = d.wedding.timezone;
  const L = (key: StringKey, vars?: Record<string, string | number>) => esc(t(lang, key, vars));
  const base = o.base ?? `/i/${encodeURIComponent(o.token)}`;
  const design = o.design ?? parseDesign(d.wedding.design);
  const join = base.includes("?") ? "&" : "?";

  const langs =
    o.languages.length > 1
      ? `<nav class="langs" aria-label="Language">${o.languages
          .map(
            (l) =>
              `<a href="${esc(base)}${join}lang=${esc(l)}" lang="${esc(l)}"${l === lang ? ' aria-current="true"' : ""}>${esc(languageName(l))}</a>`,
          )
          .join("")}</nav>`
      : "";

  const greeting = pick(d.wedding.greeting_i18n, lang, fb);
  const opening = openingLine(design, lang, fb);
  const hosts = pickMap(design.hosts, lang, fb);
  const verse = verseLines(design, lang, fb);
  const header = `<div class="hero"><div class="wrap">${langs}<header class="masthead">
${opening ? `<p class="opening" lang="${esc(opening.lang)}">${esc(opening.text)}</p>` : ""}
${design.image ? `<img class="art art-${design.imageStyle}" src="/media/${esc(design.image.key)}" alt="${design.imageStyle === "card" ? L("cardAlt") : ""}" decoding="async">` : ""}
${design.monogram ? `<p class="monogram">${esc(design.monogram)}</p>` : ""}
<h1>${esc(t(lang, "greeting", { name: "\u0000" })).replace("\u0000", `<bdi>${esc(d.contact.display_name)}</bdi>`)}</h1>
${hosts ? `<p class="hosts" dir="auto">${multiline(hosts)}</p>` : ""}
${greeting ? `<p dir="auto">${multiline(greeting)}</p>` : ""}
<p>${L(d.invitations.length ? "intro" : "nothing")}</p>
${verse.length ? `<blockquote class="verse">${verse.map((v) => `<p lang="${esc(v.lang)}" dir="${dir(v.lang)}">${esc(v.text)}</p>${v.cite ? `<cite lang="${esc(v.lang)}" dir="${dir(v.lang)}">${esc(v.cite)}</cite>` : ""}`).join("")}</blockquote>` : ""}
</header></div></div>`;

  const notes: string[] = [];
  if (o.saved) notes.push(`<p class="note" role="status">${L("saved")}</p>`);
  if (Object.keys(errors).length) notes.push(`<p class="note err" role="alert">${L("fixErrors")}</p>`);
  for (const u of d.updates) {
    const msg = pick(u.message_i18n, lang, fb);
    if (msg) notes.push(`<p class="note"><b>${L("update")}:</b> <span dir="auto">${multiline(msg)}</span></p>`);
  }

  const giftText = d.wedding.gift_enabled ? pick(d.wedding.gift_text_i18n, lang, fb) : null;
  const gift =
    d.wedding.gift_enabled && d.wedding.gift_url
      ? `<section class="card gift">${giftText ? `<p dir="auto">${multiline(giftText)}</p>` : ""}<a href="${esc(d.wedding.gift_url)}" rel="noopener noreferrer" target="_blank">${L("gift")}</a></section>`
      : "";

  const form = rsvpForm(d, { lang, state, errors, now, action: `${base}${join}lang=${lang}` });

  // The privacy promise, on every guest page (src/html.ts privacyPage says the rest).
  const purge = d.wedding.last_event_end === null ? null : d.wedding.last_event_end + RETENTION_DAYS * 86400;
  const privacy = `<footer class="privacy"><p>${L("privacyLine")}${purge === null ? "" : ` ${esc(t(lang, "privacyDeleted", { date: fmtDay(purge, lang, tz) }))}`}</p><a href="/privacy?lang=${esc(lang)}">${L("privacyLink")}</a></footer>`;

  // Link preview (WhatsApp, iMessage...): the Invite Card and the page title. Never the Contact's name.
  const preview =
    design.card && o.origin
      ? `\n<meta property="og:type" content="website"><meta property="og:title" content="${L("pageTitle")}">` +
        `<meta property="og:image" content="${esc(`${o.origin}/media/${design.card.key}`)}"><meta property="og:image:width" content="1200">` +
        `<meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`
      : "";
  return layout(lang, t(lang, "pageTitle"), `${header}<main>${notes.join("")}${form}${gift}${privacy}</main>`, themeCss(design), `orn-${design.ornament}`, preview);
}

export type FormOpts = { lang: string; state: FormState; errors: Errors; now: number; action: string; host?: boolean };

/** The RSVP cards and form. Guests can only answer open Invitations; a host (o.host) can answer any, compactly. */
export function rsvpForm(d: PersonalData, o: FormOpts): string {
  const { lang, errors, state, now } = o;
  const fb = d.wedding.default_lang;
  const tz = d.wedding.timezone;
  const L = (key: StringKey, vars?: Record<string, string | number>) => esc(t(lang, key, vars));
  const errFor = (name: string) => (errors[name] ? `<p class="err-text" id="e-${esc(name)}">${L(errors[name])}</p>` : "");
  const invalid = (name: string) => (errors[name] ? ` aria-invalid="true" aria-describedby="e-${esc(name)}"` : "");

  const anyOpen = o.host || d.invitations.some((inv) => isOpen(inv, now));
  const maxPerKind = { adult: 0, child: 0 };
  const cards = d.invitations.map((inv) => {
    const guestOpen = isOpen(inv, now);
    const open = o.host || guestOpen;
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
      const ordered = orderedSeats(d.seats, inv.id);
      const seatBlock = (s: SeatRow, n: number) => {
        const sf = f.seats[s.id];
        const label = s.kind === "adult" ? L("adult", { n }) : L("child", { n });
        const flagBoxes = DIETARY_FLAGS.map(
          (fl) =>
            `<label><input type="checkbox" name="${field.flags(s.id)}" value="${fl}"${sf.flags.includes(fl) ? " checked" : ""}> ${L(fl)}</label>`,
        ).join("");
        const dietOpen = sf.flags.length > 0 || sf.note !== "" || errors[field.note(s.id)] ? " open" : "";
        return `<div class="seat">
<p class="seat-h">${label}</p>
<div class="details">
<label>${L("name")}<input type="text" name="${field.name(s.id)}" value="${esc(sf.name)}" maxlength="${LIMITS.name}" autocomplete="off"${invalid(field.name(s.id))}></label>${errFor(field.name(s.id))}
${s.kind === "child" ? `<label class="inline"><input type="checkbox" name="${field.infant(s.id)}" value="1"${sf.infant ? " checked" : ""}> ${L("infant")}</label>` : ""}
<details${dietOpen}><summary>${L("dietary")}</summary>
<div class="flags">${flagBoxes}</div>
<label>${L("dietaryNote")}<input type="text" name="${field.note(s.id)}" value="${esc(sf.note)}" maxlength="${LIMITS.note}" autocomplete="off"${invalid(field.note(s.id))}></label>${errFor(field.note(s.id))}
</details>
</div></div>`;
      };
      // One dropdown per kind, 0..allotment; it confirms the first N Seats of that kind (orderedSeats).
      const kinds = (["adult", "child"] as const)
        .map((kind) => {
          const mine = ordered.filter((s) => s.kind === kind);
          if (!mine.length) return null;
          const chosen = mine.filter((s) => f.seats[s.id]?.coming).length;
          const name = kind === "adult" ? field.adults(inv.id) : field.children(inv.id);
          const options = Array.from({ length: mine.length + 1 }, (_, v) => `<option value="${v}"${v === chosen ? " selected" : ""}>${v}</option>`).join("");
          return {
            kind,
            count: mine.length,
            select: `<label>${L(kind === "adult" ? "adultsCount" : "childrenCount")}<select name="${name}" class="count-${kind}">${options}</select></label>`,
            blocks: `<div class="seats-${kind}">${mine.map((s, i) => seatBlock(s, i + 1)).join("")}</div>`,
          };
        })
        .filter((k) => k !== null);

      body = `<fieldset><legend class="sr">${esc(name)}</legend><div class="choices">
<label><input type="radio" name="${field.choice(inv.id)}" value="accept"${f.choice === "accept" ? " checked" : ""}${invalid(field.choice(inv.id))}> ${L("accept")}</label>
<label><input type="radio" class="choice-decline" name="${field.choice(inv.id)}" value="decline"${f.choice === "decline" ? " checked" : ""}> ${L("decline")}</label>
</div>${errFor(field.choice(inv.id))}</fieldset>
${kinds.length ? `<fieldset class="seats"><legend>${L("whoComing")}</legend><div class="counts">${kinds.map((k) => k.select).join("")}</div>${kinds.map((k) => k.blocks).join("")}</fieldset>` : ""}
<div class="msg"><label>${L("message")}<textarea name="${field.message(inv.id)}" maxlength="${LIMITS.message}"${invalid(field.message(inv.id))}>${esc(f.message)}</textarea></label>${errFor(field.message(inv.id))}</div>`;
      for (const k of kinds) maxPerKind[k.kind] = Math.max(maxPerKind[k.kind], k.count);
    } else if (!open) {
      const names = confirmed.map((s) => s.attendee_name).filter(Boolean);
      body = `<p class="deadline">${L("closed")}</p>${names.length ? `<ul class="closed-list">${names.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}`;
    }

    return `<section class="card" aria-labelledby="h-${esc(inv.id)}">
<h2 id="h-${esc(inv.id)}" dir="auto">${esc(name)}</h2>
<p class="meta"><b>${esc(fmtDate(inv.starts_at, lang, tz))}</b></p>
${o.host ? "" : where ? `<p class="meta">${where}${inv.maps_url ? ` · <a href="${esc(inv.maps_url)}" rel="noopener noreferrer" target="_blank">${L("maps")}</a>` : ""}</p>` : ""}
${!o.host && details ? `<p dir="auto">${multiline(details)}</p>` : ""}
${!o.host && directions ? `<p class="meta" dir="auto">${multiline(directions)}</p>` : ""}
${!o.host && children ? `<p class="meta" dir="auto">${multiline(children)}</p>` : ""}
${inv.needs_reconfirm && open ? `<p class="note err">${L("reconfirm")}</p>` : ""}
<span class="status">${status}</span>
${guestOpen ? `<p class="deadline">${L("replyBy", { date: fmtDate(inv.headcount_lock_at, lang, tz) })}</p>` : o.host ? `<p class="deadline">Replies are closed for guests. You can still change this reply.</p>` : ""}
${body}
</section>`;
  });

  const consentLabel = o.host ? "The guest agreed that dietary notes are shared with the caterer only." : t(lang, "consent");
  if (!anyOpen) return cards.join("");
  return `${countStyles(maxPerKind)}<form method="post" action="${esc(o.action)}" novalidate>
${cards.join("")}
<label class="consent"><input type="checkbox" name="${field.consent}" value="1"${state.consent ? " checked" : ""}${invalid(field.consent)}> <span>${esc(consentLabel)}</span></label>${errFor(field.consent)}
<button type="submit">${o.host ? "Save reply" : L("send")}</button>
</form>`;
}

/**
 * Show only as many name blocks as the dropdown says are coming, without JavaScript:
 * when the chosen count is v, hide the blocks after the v-th. One rule per possible value.
 */
function countStyles(max: { adult: number; child: number }): string {
  const rules = (["adult", "child"] as const).flatMap((kind) =>
    Array.from(
      { length: max[kind] },
      (_, v) => `.card:has(.count-${kind} option[value="${v}"]:checked) .seats-${kind}>.seat:nth-child(n+${v + 1})`,
    ),
  );
  return rules.length ? `<style>${rules.join(",")}{display:none}</style>` : "";
}
