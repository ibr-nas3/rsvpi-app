// The Personal Link page. No client JavaScript: show/hide uses CSS :has(), so the page works without it.

import type { PersonalData } from "./db.ts";
import { esc, layout, multiline } from "./html.ts";
import { languageName, pick, t, type StringKey } from "./i18n.ts";
import { DIETARY_FLAGS, LIMITS, field, isOpen, visibleSeats, type Errors, type FormState } from "./rsvp.ts";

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

type PageOpts = { lang: string; languages: string[]; token: string; state: FormState; errors: Errors; saved: boolean; now: number };

export function personalPage(d: PersonalData, o: PageOpts): string {
  const { lang, errors, state, now } = o;
  const fb = d.wedding.default_lang;
  const tz = d.wedding.timezone;
  const L = (key: StringKey, vars?: Record<string, string | number>) => esc(t(lang, key, vars));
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
  const header = `<div class="hero"><div class="wrap">${langs}<header class="masthead">
<h1>${L("greeting", { name: d.contact.display_name })}</h1>
${greeting ? `<p>${multiline(greeting)}</p>` : ""}
<p>${L(d.invitations.length ? "intro" : "nothing")}</p></header></div></div>`;

  const notes: string[] = [];
  if (o.saved) notes.push(`<p class="note" role="status">${L("saved")}</p>`);
  if (Object.keys(errors).length) notes.push(`<p class="note err" role="alert">${L("fixErrors")}</p>`);
  for (const u of d.updates) {
    const msg = pick(u.message_i18n, lang, fb);
    if (msg) notes.push(`<p class="note"><b>${L("update")}:</b> ${multiline(msg)}</p>`);
  }

  const giftText = d.wedding.gift_enabled ? pick(d.wedding.gift_text_i18n, lang, fb) : null;
  const gift =
    d.wedding.gift_enabled && d.wedding.gift_url
      ? `<section class="card gift">${giftText ? `<p>${multiline(giftText)}</p>` : ""}<a href="${esc(d.wedding.gift_url)}" rel="noopener noreferrer" target="_blank">${L("gift")}</a></section>`
      : "";

  const form = rsvpForm(d, { lang, state, errors, now, action: `${base}?lang=${lang}` });

  return layout(lang, t(lang, "pageTitle"), `${header}<main>${notes.join("")}${form}${gift}</main>`);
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
${o.host ? "" : where ? `<p class="meta">${where}${inv.maps_url ? ` · <a href="${esc(inv.maps_url)}" rel="noopener noreferrer" target="_blank">${L("maps")}</a>` : ""}</p>` : ""}
${!o.host && details ? `<p>${multiline(details)}</p>` : ""}
${!o.host && directions ? `<p class="meta">${multiline(directions)}</p>` : ""}
${!o.host && children ? `<p class="meta">${multiline(children)}</p>` : ""}
${inv.needs_reconfirm && open ? `<p class="note err">${L("reconfirm")}</p>` : ""}
<span class="status">${status}</span>
${guestOpen ? `<p class="deadline">${L("replyBy", { date: fmtDate(inv.headcount_lock_at, lang, tz) })}</p>` : o.host ? `<p class="deadline">Replies are closed for guests. You can still change this reply.</p>` : ""}
${body}
</section>`;
  });

  const consentLabel = o.host ? "The guest agreed that dietary notes are shared with the caterer only." : t(lang, "consent");
  if (!anyOpen) return cards.join("");
  return `<form method="post" action="${esc(o.action)}" novalidate>
${cards.join("")}
<label class="consent"><input type="checkbox" name="${field.consent}" value="1"${state.consent ? " checked" : ""}${invalid(field.consent)}> <span>${esc(consentLabel)}</span></label>${errFor(field.consent)}
<button type="submit">${o.host ? "Save reply" : L("send")}</button>
</form>`;
}
