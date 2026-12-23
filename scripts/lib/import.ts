// Pure functions behind scripts/import-guests.ts: parse a Wedding config + guest CSV and build idempotent SQL.

import { token, uuidv7 } from "../../src/ids.ts";
import { normalizePhone } from "../../src/phone.ts";
import { PLANS, isCurrency, isPlanId, type Currency, type PlanId } from "../../src/plans.ts";

export { normalizePhone, token, uuidv7 };

export type Texts = Record<string, string>; // language → text

export type WeddingConfig = {
  wedding: {
    id: string;
    name: string;
    timezone: string;
    default_lang: string;
    languages: string[];
    default_country_code?: string; // e.g. "+962", used for local numbers like 0791234567
    greeting?: Texts;
    gift?: { url: string; text?: Texts } | null;
    invite_message?: Texts; // tap-to-send text; {name} and {link} are replaced
    plan?: PlanId; // owner-only: set when given, else a new Wedding starts on "free" and an existing one keeps its plan
    currency?: Currency;
  };
  host_groups: string[];
  occasions?: Array<{
    id: string;
    name: Texts;
    children_note?: Texts;
    venue_name?: string;
    venue_address?: string;
    maps_url?: string;
    directions?: Texts;
  }>;
  events: Array<{
    id: string;
    occasion?: string | null;
    name: Texts;
    details?: Texts;
    starts_at: string; // local time in the Wedding's timezone, "YYYY-MM-DDTHH:mm"
    ends_at?: string;
    headcount_lock_at: string;
    capacity?: number;
    venue_name?: string;
    venue_address?: string;
    maps_url?: string;
    directions?: Texts;
  }>;
};

export type GuestRow = {
  line: number;
  name: string;
  phone: string | null; // E.164
  hostGroup: string | null;
  lang: string;
  notes: string | null;
  seats: Record<string, { adults: number; children: number }>; // event id → seats
};

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

/** RFC 4180 CSV: quoted fields, doubled quotes, commas and newlines inside quotes. */
export function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const text = input.replace(/^﻿/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/** "2/1" → 2 adults, 1 child; "2" → 2 adults; "" → not invited. */
export function parseSeats(raw: string): { adults: number; children: number } | null {
  const s = raw.trim();
  if (!s) return null;
  const m = /^(\d{1,2})(?:\s*\/\s*(\d{1,2}))?$/.exec(s);
  if (!m) throw new Error(`seats "${raw}" should look like 2/1 (adults/children)`);
  const adults = Number(m[1]);
  const children = Number(m[2] ?? 0);
  if (adults + children === 0) throw new Error(`seats "${raw}" is zero; leave the cell blank if not invited`);
  return { adults, children };
}

const REQUIRED = ["name", "phone", "host_group", "language"];

export function parseGuests(csv: string, config: WeddingConfig): GuestRow[] {
  const [header, ...rows] = parseCsv(csv);
  if (!header) throw new Error("guest CSV is empty");
  const cols = header.map((h) => h.trim());
  for (const r of REQUIRED) if (!cols.includes(r)) throw new Error(`guest CSV is missing the "${r}" column`);
  const eventIds = new Set(config.events.map((e) => e.id));
  const known = new Set([...REQUIRED, "notes"]);
  for (const c of cols) {
    if (!known.has(c) && !eventIds.has(c)) throw new Error(`guest CSV column "${c}" is neither a known column nor an event id`);
  }

  const errors: string[] = [];
  const out: GuestRow[] = [];
  const phones = new Set<string>();
  const phoneless = new Set<string>();
  rows.forEach((r, idx) => {
    const line = idx + 2;
    const get = (c: string) => (r[cols.indexOf(c)] ?? "").trim();
    try {
      const name = get("name");
      if (!name) throw new Error("name is empty");
      const phone = normalizePhone(get("phone"), config.wedding.default_country_code);
      const hostGroup = get("host_group") || null;
      if (hostGroup && !config.host_groups.includes(hostGroup)) throw new Error(`host group "${hostGroup}" isn't in the config`);
      const lang = get("language") || config.wedding.default_lang;
      if (!config.wedding.languages.includes(lang)) throw new Error(`language "${lang}" isn't offered by the wedding`);
      const seats: GuestRow["seats"] = {};
      for (const id of eventIds) {
        if (!cols.includes(id)) continue;
        const s = parseSeats(get(id));
        if (s) seats[id] = s;
      }
      if (phone) {
        if (phones.has(phone)) throw new Error(`phone ${phone} appears twice`);
        phones.add(phone);
      } else {
        if (phoneless.has(name)) throw new Error(`two guests named "${name}" have no phone; add a phone or make the names distinct`);
        phoneless.add(name);
      }
      out.push({ line, name, phone, hostGroup, lang, notes: get("notes") || null, seats });
    } catch (e) {
      errors.push(`line ${line}: ${(e as Error).message}`);
    }
  });
  if (errors.length) throw new Error(`guest CSV has problems:\n  ${errors.join("\n  ")}`);
  return out;
}

// ---------------------------------------------------------------------------
// Time and ids
// ---------------------------------------------------------------------------

function offsetMs(t: number, tz: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(t));
  const g = (k: string) => Number(parts.find((p) => p.type === k)?.value);
  return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second")) - t;
}

/** Local wall-clock time in an IANA timezone → unix seconds. */
export function zonedToUnix(local: string, tz: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) throw new Error(`time "${local}" should look like 2027-04-17T19:00`);
  const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  let t = wall;
  for (let i = 0; i < 3; i++) t = wall - offsetMs(t, tz);
  return Math.floor(t / 1000);
}

// ---------------------------------------------------------------------------
// SQL
// ---------------------------------------------------------------------------

export const q = (v: string | number | null | undefined): string =>
  v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : `'${v.replace(/'/g, "''")}'`;

/** Host text as stored in *_i18n columns: every given language published, written by the host. */
export const i18n = (texts?: Texts): string | null =>
  texts && Object.keys(texts).length
    ? JSON.stringify(Object.fromEntries(Object.entries(texts).map(([l, text]) => [l, { text, status: "published", source: "host" }])))
    : null;

export function validateConfig(c: WeddingConfig): void {
  const w = c.wedding;
  try {
    new Intl.DateTimeFormat("en", { timeZone: w.timezone });
  } catch {
    throw new Error(`timezone "${w.timezone}" isn't a valid IANA timezone`);
  }
  if (!w.languages.includes(w.default_lang)) throw new Error("default_lang must be one of languages");
  if (w.plan !== undefined && !isPlanId(w.plan)) throw new Error(`plan "${w.plan}" isn't one of free, wedding, large`);
  if (w.currency !== undefined && !isCurrency(w.currency)) throw new Error(`currency "${w.currency}" isn't one of GBP, EUR, USD`);
  const occasions = new Set((c.occasions ?? []).map((o) => o.id));
  const seen = new Set<string>();
  for (const e of c.events) {
    if (seen.has(e.id)) throw new Error(`event id "${e.id}" is used twice`);
    seen.add(e.id);
    if (e.occasion && !occasions.has(e.occasion)) throw new Error(`event "${e.id}" names unknown occasion "${e.occasion}"`);
    const start = zonedToUnix(e.starts_at, w.timezone);
    if (zonedToUnix(e.headcount_lock_at, w.timezone) > start) throw new Error(`event "${e.id}": headcount_lock_at is after starts_at`);
    if (e.ends_at && zonedToUnix(e.ends_at, w.timezone) <= start) throw new Error(`event "${e.id}": ends_at is not after starts_at`);
    if (!e.occasion && !e.venue_name) throw new Error(`event "${e.id}" has no occasion, so it needs its own venue_name`);
  }
}

/**
 * Idempotent import: re-running updates names, languages, notes and Host Groups, and adds new Contacts
 * and Invitations. It never deletes, never changes Personal Link tokens, and only allocates Seats to
 * Invitations that have none yet.
 */
export function buildImportSql(c: WeddingConfig, guests: GuestRow[]): string {
  validateConfig(c);
  // The contact_household_cap trigger is the real check; this one fails early with a clearer message when the CSV
  // alone is over the plan's cap. A plan isn't known here unless the config names it, so "free" is assumed.
  const cap = PLANS[c.wedding.plan ?? "free"].households;
  if (guests.length > cap) {
    throw new Error(`the guest list has ${guests.length} households, over the ${c.wedding.plan ?? "free"} plan's ${cap}; set "plan" in the wedding config`);
  }
  const w = c.wedding;
  const W = q(w.id);
  const tz = w.timezone;
  const s: string[] = [];

  s.push(`INSERT INTO wedding (id, name, timezone, default_lang, languages, greeting_i18n, gift_enabled, gift_text_i18n, gift_url, invite_message_i18n, default_country_code, plan, currency)
VALUES (${W}, ${q(w.name)}, ${q(tz)}, ${q(w.default_lang)}, ${q(JSON.stringify(w.languages))}, ${q(i18n(w.greeting))}, ${w.gift ? 1 : 0}, ${q(i18n(w.gift?.text))}, ${q(w.gift?.url)}, ${q(i18n(w.invite_message))}, ${q(w.default_country_code)}, ${q(w.plan ?? "free")}, ${q(w.currency ?? "GBP")})
ON CONFLICT (id) DO UPDATE SET name = excluded.name, timezone = excluded.timezone, default_lang = excluded.default_lang,
  languages = excluded.languages, greeting_i18n = excluded.greeting_i18n, gift_enabled = excluded.gift_enabled,
  gift_text_i18n = excluded.gift_text_i18n, gift_url = excluded.gift_url, invite_message_i18n = excluded.invite_message_i18n,
  default_country_code = excluded.default_country_code${w.plan ? ", plan = excluded.plan" : ""}${w.currency ? ", currency = excluded.currency" : ""};`);

  for (const name of c.host_groups) {
    s.push(`INSERT INTO host_group (id, wedding_id, name) VALUES (${q(uuidv7())}, ${W}, ${q(name)}) ON CONFLICT (wedding_id, name) DO NOTHING;`);
  }

  for (const o of c.occasions ?? []) {
    s.push(`INSERT INTO occasion (id, wedding_id, name_i18n, children_note_i18n, venue_name, venue_address, maps_url, directions_i18n)
VALUES (${q(o.id)}, ${W}, ${q(i18n(o.name))}, ${q(i18n(o.children_note))}, ${q(o.venue_name)}, ${q(o.venue_address)}, ${q(o.maps_url)}, ${q(i18n(o.directions))})
ON CONFLICT (id) DO UPDATE SET name_i18n = excluded.name_i18n, children_note_i18n = excluded.children_note_i18n,
  venue_name = excluded.venue_name, venue_address = excluded.venue_address, maps_url = excluded.maps_url,
  directions_i18n = excluded.directions_i18n;`);
  }

  c.events.forEach((e, i) => {
    s.push(`INSERT INTO event (id, wedding_id, occasion_id, name_i18n, details_i18n, starts_at, ends_at, venue_name, venue_address, maps_url, directions_i18n, capacity, headcount_lock_at, sort_order)
VALUES (${q(e.id)}, ${W}, ${q(e.occasion ?? null)}, ${q(i18n(e.name))}, ${q(i18n(e.details))}, ${zonedToUnix(e.starts_at, tz)}, ${e.ends_at ? zonedToUnix(e.ends_at, tz) : "NULL"},
  ${q(e.venue_name)}, ${q(e.venue_address)}, ${q(e.maps_url)}, ${q(i18n(e.directions))}, ${q(e.capacity)}, ${zonedToUnix(e.headcount_lock_at, tz)}, ${i})
ON CONFLICT (id) DO UPDATE SET occasion_id = excluded.occasion_id, name_i18n = excluded.name_i18n, details_i18n = excluded.details_i18n,
  starts_at = excluded.starts_at, ends_at = excluded.ends_at, venue_name = excluded.venue_name, venue_address = excluded.venue_address,
  maps_url = excluded.maps_url, directions_i18n = excluded.directions_i18n, capacity = excluded.capacity,
  headcount_lock_at = excluded.headcount_lock_at, sort_order = excluded.sort_order;`);
  });

  for (const g of guests) {
    const contactRef = g.phone
      ? `(SELECT id FROM contact WHERE wedding_id = ${W} AND phone_e164 = ${q(g.phone)})`
      : `(SELECT id FROM contact WHERE wedding_id = ${W} AND phone_e164 IS NULL AND display_name = ${q(g.name)})`;
    const values = `${q(uuidv7())}, ${W}, ${q(g.name)}, ${q(g.phone)}, ${q(g.lang)}, ${q(g.notes)}, ${q(token())}`;
    if (g.phone) {
      s.push(`INSERT INTO contact (id, wedding_id, display_name, phone_e164, preferred_lang, host_notes, personal_token)
VALUES (${values})
ON CONFLICT (wedding_id, phone_e164) WHERE phone_e164 IS NOT NULL DO UPDATE SET display_name = excluded.display_name,
  preferred_lang = excluded.preferred_lang, host_notes = excluded.host_notes, updated_at = unixepoch();`);
    } else {
      s.push(`INSERT INTO contact (id, wedding_id, display_name, phone_e164, preferred_lang, host_notes, personal_token)
SELECT ${values} WHERE NOT EXISTS ${contactRef.replace("SELECT id", "SELECT 1")};
UPDATE contact SET preferred_lang = ${q(g.lang)}, host_notes = ${q(g.notes)}, updated_at = unixepoch() WHERE id = ${contactRef};`);
    }

    for (const [eventId, seats] of Object.entries(g.seats)) {
      const hg = g.hostGroup ? `(SELECT id FROM host_group WHERE wedding_id = ${W} AND name = ${q(g.hostGroup)})` : "NULL";
      s.push(`INSERT INTO invitation (id, wedding_id, contact_id, event_id, host_group_id, checkin_code)
VALUES (${q(uuidv7())}, ${W}, ${contactRef}, ${q(eventId)}, ${hg}, ${q(token(18))})
ON CONFLICT (contact_id, event_id) DO UPDATE SET host_group_id = excluded.host_group_id, updated_at = unixepoch();`);
      const rows = [
        ...Array.from({ length: seats.adults }, () => `(${q(uuidv7())}, 'adult')`),
        ...Array.from({ length: seats.children }, () => `(${q(uuidv7())}, 'child')`),
      ];
      // One statement for all Seats, so "only if the Invitation has none yet" is checked once.
      s.push(`INSERT INTO seat (id, invitation_id, kind)
SELECT v.column1, i.id, v.column2 FROM invitation i, (VALUES ${rows.join(", ")}) AS v
WHERE i.contact_id = ${contactRef} AND i.event_id = ${q(eventId)}
  AND NOT EXISTS (SELECT 1 FROM seat x WHERE x.invitation_id = i.id);`);
    }
  }

  return s.join("\n") + "\n";
}

/** Tap-to-send WhatsApp link (wa.me) carrying the invite message in the Contact's language. */
export function whatsappLink(phone: string, message: string): string {
  return `https://wa.me/${phone.replace(/^\+/, "")}?text=${encodeURIComponent(message)}`;
}

export function inviteMessage(c: WeddingConfig, lang: string, name: string, link: string): string {
  const tpl =
    c.wedding.invite_message?.[lang] ??
    c.wedding.invite_message?.[c.wedding.default_lang] ??
    "Assalamu alaikum {name}! Please reply to our invitation here: {link}";
  return tpl.replaceAll("{name}", name).replaceAll("{link}", link);
}

export const csvCell = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
