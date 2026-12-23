// Admin routes. Served only by the admin Worker (ROLE=admin), behind Cloudflare Access, and every request
// re-verifies Access's JWT and checks the email against wedding_admin.

import { adminEmail } from "./access.ts";
import {
  applySeatPlans,
  catererSeats,
  ConflictError,
  contactDetail,
  createGuest,
  householdCount,
  eventStats,
  events as listEvents,
  guests as listGuests,
  hostGroups,
  previewData,
  rotateToken,
  printRows,
  saveDesign,
  setDesignImage,
  updateContact,
  weddingDesign,
  weddingsFor,
  type AdminWedding,
  type SeatPlan,
  occasions as listOccasions,
  setChildrenSeating,
} from "./admin-db.ts";
import { catererCsv, cateringPlan, filterGuests, guestsCsv, seatChange, seatCount, type Guest } from "./admin-logic.ts";
import { designPage, eventName, guestPage, guestsPage, messagePage, newGuestPage, overviewPage, type GuestPageOpts, type Shell, reservePage, catererPage } from "./admin-views.ts";
import { CARD_JS } from "./card-script.ts";
import { applyTemplate, cardSpec, designFromForm, isTemplate, parseDesign, TEMPLATES, type Design } from "./design.ts";
import { MEDIA_MAX_BYTES, mediaKey, sniffImage } from "./media.ts";
import { printPage, type PrintEvent, type PrintGuest } from "./print.ts";
import { REPLY_WINDOWS, RESERVE_MAX_SEATS, addReserve, inviteFromReserve, removeReserve, replyByFor, reserveEntries } from "./reserve.ts";
import type { I18nMap } from "./i18n.ts";
import { personalPage } from "./views.ts";
import { savePlan } from "./db.ts";
import type { Env } from "./env.ts";
import { HEADERS, htmlResponse } from "./html.ts";
import { normalizePhone } from "./phone.ts";
import { formStateFromDb, formStateFromSubmission, plan } from "./rsvp.ts";
import { DESIGN_PAGE_CSP, UI_LANGS, uiLang } from "./html.ts";
import { dir, t } from "./i18n.ts";
import { inviteText, whatsappLink } from "./whatsapp.ts";

const now = () => Math.floor(Date.now() / 1000);
const redirect = (to: string) => new Response(null, { status: 303, headers: { location: to, "cache-control": "no-store" } });

/** Forms are only accepted from our own pages (Access's cookie would otherwise ride along on cross-site POSTs). */
function sameOrigin(request: Request, url: URL): boolean {
  const origin = request.headers.get("origin");
  if (origin) return origin === url.origin;
  return request.headers.get("sec-fetch-site") === "same-origin";
}

function languagesOf(w: AdminWedding): string[] {
  try {
    const v: unknown = JSON.parse(w.languages);
    if (Array.isArray(v) && v.length) return v.filter((x): x is string => typeof x === "string");
  } catch {
    /* fall through */
  }
  return [w.default_lang];
}

type Ctx = { env: Env; db: D1Database; shell: (active: string) => Shell; wedding: AdminWedding };

async function weddingExtras(db: D1Database, weddingId: string) {
  return db
    .prepare("SELECT invite_message_i18n, default_country_code FROM wedding WHERE id = ?")
    .bind(weddingId)
    .first<{ invite_message_i18n: string | null; default_country_code: string | null }>();
}

function guestLinks(env: Env, wedding: AdminWedding, message: string | null) {
  const base = (env.GUEST_BASE_URL ?? "").replace(/\/$/, "");
  return (g: { name: string; phone: string | null; lang: string }, token: string) => {
    const personal = `${base}/i/${token}`;
    return {
      personal,
      whatsapp: g.phone ? whatsappLink(g.phone, inviteText(message, g.lang, wedding.default_lang, g.name, personal)) : null,
    };
  };
}

export async function handleAdmin(request: Request, env: Env, url: URL): Promise<Response> {
  const email = await adminEmail(request, env);
  if (!email) return htmlResponse(messagePage("Sign-in required", "Open this page through Cloudflare Access to sign in."), 403);
  const weddings = await weddingsFor(env.DB, email);
  if (!weddings.length) {
    return htmlResponse(messagePage("No access", `${email} isn't an admin of any wedding. Ask the owner to add you.`), 403);
  }
  const wedding = weddings.find((w) => w.id === url.searchParams.get("w")) ?? weddings[0];
  const ctx: Ctx = { env, db: env.DB, wedding, shell: (active) => ({ email, wedding, weddings, active }) };

  if (request.method === "POST" && !sameOrigin(request, url)) return new Response("Cross-site form rejected", { status: 403 });

  const path = url.pathname.replace(/\/+$/, "") || "/admin";
  const guest = /^\/admin\/guests\/([0-9a-f-]{36})(?:\/(contact|seats|rsvp|rotate))?$/.exec(path);
  const attended = /^\/admin\/events\/([A-Za-z0-9_-]{1,64})\/attended$/.exec(path);
  const reserve = /^\/admin\/reserve\/([0-9a-f-]{36})\/(invite|remove)$/.exec(path);

  if (request.method === "GET" || request.method === "HEAD") {
    if (path === "/admin") return overview(ctx, flashText(url.searchParams.get("saved")));
    if (path === "/admin/reserve") return reserveGet(ctx, url);
    if (path === "/admin/guests") return guestList(ctx, url);
    if (path === "/admin/guests/new") return newGuestForm(ctx, {});
    if (path === "/admin/print") return printInvitations(ctx, url);
    if (path === "/admin/caterer.csv") return caterer(ctx, "csv");
    if (path === "/admin/guests.csv") return guestsExport(ctx);
    if (path === "/admin/caterer") return caterer(ctx, "page", flashText(url.searchParams.get("saved")));
    if (path === "/admin/design") return designGet(ctx, url);
    if (path === "/admin/design/preview") return designPreview(ctx, request, url);
    if (path === "/admin/design/card.js") {
      return new Response(CARD_JS, {
        headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" },
      });
    }
    if (guest && !guest[2]) return guestDetail(ctx, guest[1], { flash: flashText(url.searchParams.get("saved")) });
  }
  if (request.method === "POST") {
    if (path === "/admin/guests/new") return createGuestPost(ctx, await request.formData());
    if (path === "/admin/reserve/add") return reserveAdd(ctx, await request.formData());
    if (path === "/admin/caterer/seating") return seatingPost(ctx, await request.formData());
    if (attended) return attendedPost(ctx, attended[1], await request.formData());
    if (reserve?.[2] === "invite") return reserveInvite(ctx, reserve[1], await request.formData());
    if (reserve?.[2] === "remove") {
      await removeReserve(ctx.db, wedding.id, reserve[1]);
      return redirect("/admin/reserve?saved=reserve-removed");
    }
    if (path === "/admin/design") return designPost(ctx, await request.formData());
    if (path === "/admin/design/image") return imagePost(ctx, request);
    if (path === "/admin/design/image/remove") return imageRemove(ctx);
    if (path === "/admin/design/card") return cardPost(ctx, request);
    if (path === "/admin/design/template") return templatePost(ctx, await request.formData());
    if (path === "/admin/design/languages") return languagesPost(ctx, await request.formData());
    if (path === "/admin/design/card/remove") return cardRemove(ctx);
    if (guest?.[2] === "contact") return contactPost(ctx, guest[1], await request.formData());
    if (guest?.[2] === "seats") return seatsPost(ctx, guest[1], await request.formData());
    if (guest?.[2] === "rsvp") return rsvpPost(ctx, guest[1], await request.formData());
    if (guest?.[2] === "rotate") {
      await rotateToken(ctx.db, wedding.id, guest[1]);
      return redirect(`/admin/guests/${guest[1]}?saved=link`);
    }
  }
  return htmlResponse(messagePage("Not found", "There's no admin page here."), 404);
}

const FLASH: Record<string, string> = {
  created: "Guest added. Send them their link below.",
  reserved: "Guest added to the Reserve List.",
  seating: "Saved where the children sit.",
  attended: "Saved how many came.",
  "reserve-added": "Added to the Reserve List.",
  "reserve-removed": "Removed from the Reserve List.",
  invited: "Invited from the Reserve List. Send them their link below; their reply window has started.",
  contact: "Contact saved.",
  seats: "Seats saved.",
  rsvp: "Reply saved.",
  link: "Link replaced. The old link no longer works, so send the new one.",
  design: "Design saved. Guests see it now.",
  image: "Image saved. Guests see it now.",
  "image-removed": "Image removed.",
  card: "Invite card saved. New link previews show it.",
  languages: "Languages saved. Guests can switch between them now.",
  template: "Template applied. Guests see it now. If your invite card is the link preview, press Update link preview below.",
  "card-removed": "Link previews no longer show the invite card.",
};
const flashText = (key: string | null) => (key ? FLASH[key] : undefined);

function guestFilter(url: URL) {
  return {
    event: url.searchParams.get("event") || undefined,
    group: url.searchParams.get("group") || undefined,
    status: url.searchParams.get("status") || undefined,
    q: url.searchParams.get("q") || undefined,
  };
}

/** Printed Invitations for the guests the guest list's filters pick (or one Contact with ?contact=). */
async function printInvitations(ctx: Ctx, url: URL): Promise<Response> {
  const [all, rows, row] = await Promise.all([listGuests(ctx.db, ctx.wedding.id), printRows(ctx.db, ctx.wedding.id), weddingDesign(ctx.db, ctx.wedding.id)]);
  const one = url.searchParams.get("contact");
  const picked = one ? all.filter((g) => g.id === one) : filterGuests(all, guestFilter(url));
  const byContact = new Map<string, { token: string; events: PrintEvent[] }>();
  for (const r of rows) {
    const c = byContact.get(r.contact_id) ?? { token: r.personal_token, events: [] };
    c.events.push(r);
    byContact.set(r.contact_id, c);
  }
  const base = (ctx.env.GUEST_BASE_URL ?? "").replace(/\/$/, "");
  const guests: PrintGuest[] = picked.flatMap((g) => {
    const c = byContact.get(g.id);
    return c ? [{ name: g.name, lang: g.lang, link: `${base}/i/${c.token}`, events: c.events }] : [];
  });
  const back = new URL(url);
  back.pathname = "/admin/guests";
  back.searchParams.delete("contact");
  return htmlResponse(
    printPage({
      design: parseDesign(row?.design),
      defaultLang: ctx.wedding.default_lang,
      languages: languagesOf(ctx.wedding),
      timezone: ctx.wedding.timezone,
      greetingName: (lang) => t(lang, "greeting", { name: "" }).replace(/[,،]\s*$/, ""),
      guests,
      backHref: `${back.pathname}${back.search}`,
    }),
  );
}

async function guestList(ctx: Ctx, url: URL): Promise<Response> {
  const [all, evs, groups, extras] = await Promise.all([
    listGuests(ctx.db, ctx.wedding.id),
    listEvents(ctx.db, ctx.wedding.id),
    hostGroups(ctx.db, ctx.wedding.id),
    weddingExtras(ctx.db, ctx.wedding.id),
  ]);
  const f = guestFilter(url);
  const tokens = await ctx.db
    .prepare("SELECT id, personal_token FROM contact WHERE wedding_id = ?")
    .bind(ctx.wedding.id)
    .all<{ id: string; personal_token: string }>();
  const tokenOf = new Map(tokens.results.map((r) => [r.id, r.personal_token]));
  const links = guestLinks(ctx.env, ctx.wedding, extras?.invite_message_i18n ?? null);
  return htmlResponse(guestsPage(ctx.shell("guests"), all, filterGuests(all, f), evs, groups, f, (g: Guest) => links(g, tokenOf.get(g.id) ?? "")));
}

async function guestDetail(
  ctx: Ctx,
  contactId: string,
  extra: { flash?: string; form?: GuestPageOpts["form"]; rsvp?: GuestPageOpts["rsvp"]; status?: number },
): Promise<Response> {
  const d = await contactDetail(ctx.db, ctx.wedding.id, contactId);
  if (!d) return htmlResponse(messagePage("Not found", "That guest doesn't exist."), 404);
  const [evs, groups, extras] = await Promise.all([listEvents(ctx.db, ctx.wedding.id), hostGroups(ctx.db, ctx.wedding.id), weddingExtras(ctx.db, ctx.wedding.id)]);
  const links = guestLinks(ctx.env, ctx.wedding, extras?.invite_message_i18n ?? null)(
    { name: d.contact.display_name, phone: d.contact.phone_e164, lang: d.contact.preferred_lang },
    d.contact.personal_token,
  );
  return htmlResponse(
    guestPage(ctx.shell("guests"), d, {
      links,
      events: evs,
      groups,
      languages: languagesOf(ctx.wedding),
      form: extra.form ?? {},
      rsvp: extra.rsvp ?? { state: formStateFromDb(d.data.invitations, d.data.seats), errors: {} },
      now: now(),
      flash: extra.flash,
    }),
    extra.status ?? 200,
  );
}

type ContactInput = { name: string; phone: string | null; lang: string; notes: string | null; hostGroupId: string | null };

async function readContact(ctx: Ctx, form: FormData): Promise<{ ok: true; value: ContactInput } | { ok: false; error: string }> {
  const s = (k: string) => (typeof form.get(k) === "string" ? (form.get(k) as string).trim() : "");
  const name = s("name");
  if (!name) return { ok: false, error: "Name is required." };
  if (name.length > 100) return { ok: false, error: "Name is too long." };
  const notes = s("notes");
  if (notes.length > 500) return { ok: false, error: "Notes are too long." };
  const lang = s("lang");
  if (!languagesOf(ctx.wedding).includes(lang)) return { ok: false, error: "Pick one of the wedding's languages." };
  const extras = await weddingExtras(ctx.db, ctx.wedding.id);
  let phone: string | null;
  try {
    phone = normalizePhone(s("phone"), extras?.default_country_code ?? undefined);
  } catch (e) {
    return { ok: false, error: `Phone: ${(e as Error).message}.` };
  }
  const group = s("group");
  const groups = await hostGroups(ctx.db, ctx.wedding.id);
  if (group && !groups.some((g) => g.id === group)) return { ok: false, error: "Pick a side from the list." };
  return { ok: true, value: { name, phone, lang, notes: notes || null, hostGroupId: group || null } };
}

const formValues = (form: FormData) => Object.fromEntries([...form.entries()].filter((e): e is [string, string] => typeof e[1] === "string"));

async function contactPost(ctx: Ctx, contactId: string, form: FormData): Promise<Response> {
  const r = await readContact(ctx, form);
  if (!r.ok) return guestDetail(ctx, contactId, { form: { section: "contact", error: r.error, values: formValues(form) }, status: 422 });
  try {
    await updateContact(ctx.db, ctx.wedding.id, contactId, r.value);
  } catch (e) {
    if (e instanceof ConflictError) return guestDetail(ctx, contactId, { form: { section: "contact", error: e.message, values: formValues(form) }, status: 409 });
    throw e;
  }
  return redirect(`/admin/guests/${contactId}?saved=contact`);
}

/** Turn the Seats table into per-Event plans, or the first error. */
async function seatPlansFrom(
  ctx: Ctx,
  form: FormData,
  current: { invitations: Array<{ id: string; event_id: string }>; seats: Parameters<typeof seatChange>[0] },
): Promise<{ ok: true; plans: SeatPlan[] } | { ok: false; error: string }> {
  const plans: SeatPlan[] = [];
  for (const e of await listEvents(ctx.db, ctx.wedding.id)) {
    const inv = current.invitations.find((i) => i.event_id === e.id);
    const adults = seatCount(form.get(`a.${e.id}`) as string | null);
    const children = seatCount(form.get(`c.${e.id}`) as string | null);
    if (!inv && adults === 0 && children === 0) continue;
    const change = seatChange(inv ? current.seats.filter((x) => x.invitation_id === inv.id) : [], adults, children);
    if (!change.ok) return { ok: false, error: `${eventName(e.name_i18n, ctx.wedding)}: ${change.error}` };
    if (!inv || change.deleteInvitation || change.remove.length || change.add.adult || change.add.child) {
      plans.push({ eventId: e.id, invitationId: inv?.id ?? null, add: change.add, remove: change.remove, deleteInvitation: change.deleteInvitation });
    }
  }
  return { ok: true, plans };
}

async function seatsPost(ctx: Ctx, contactId: string, form: FormData): Promise<Response> {
  const d = await contactDetail(ctx.db, ctx.wedding.id, contactId);
  if (!d) return htmlResponse(messagePage("Not found", "That guest doesn't exist."), 404);
  const r = await seatPlansFrom(ctx, form, d.data);
  if (!r.ok) return guestDetail(ctx, contactId, { form: { section: "seats", error: r.error, values: formValues(form) }, status: 422 });
  await applySeatPlans(ctx.db, ctx.wedding.id, contactId, d.hostGroupId, r.plans);
  return redirect(`/admin/guests/${contactId}?saved=seats`);
}

async function rsvpPost(ctx: Ctx, contactId: string, form: FormData): Promise<Response> {
  const d = await contactDetail(ctx.db, ctx.wedding.id, contactId);
  if (!d) return htmlResponse(messagePage("Not found", "That guest doesn't exist."), 404);
  const state = formStateFromSubmission(form, d.data.invitations, d.data.seats);
  const result = plan(state, d.data.invitations, d.data.seats, now(), { host: true });
  if (!result.ok) {
    return guestDetail(ctx, contactId, { form: { section: "rsvp", error: "Please fix the highlighted fields." }, rsvp: { state, errors: result.errors }, status: 422 });
  }
  await savePlan(ctx.db, contactId, result.plan, "host");
  return redirect(`/admin/guests/${contactId}?saved=rsvp`);
}

function newGuestForm(ctx: Ctx, o: { values?: Record<string, string>; error?: string }, status = 200): Promise<Response> {
  return Promise.all([listEvents(ctx.db, ctx.wedding.id), hostGroups(ctx.db, ctx.wedding.id)]).then(([evs, groups]) =>
    htmlResponse(
      newGuestPage(ctx.shell("new"), {
        events: evs,
        groups,
        languages: languagesOf(ctx.wedding),
        values: o.values ?? { lang: ctx.wedding.default_lang },
        error: o.error,
      }),
      status,
    ),
  );
}

async function createGuestPost(ctx: Ctx, form: FormData): Promise<Response> {
  const r = await readContact(ctx, form);
  if (!r.ok) return newGuestForm(ctx, { values: formValues(form), error: r.error }, 422);
  const seats = await seatPlansFrom(ctx, form, { invitations: [], seats: [] });
  if (!seats.ok) return newGuestForm(ctx, { values: formValues(form), error: seats.error }, 422);
  let id: string;
  try {
    id = await createGuest(ctx.db, ctx.wedding.id, ctx.wedding.plan, r.value);
  } catch (e) {
    if (e instanceof ConflictError) return newGuestForm(ctx, { values: formValues(form), error: e.message }, 409);
    throw e;
  }
  if (form.get("reserve") === "1") {
    for (const p of seats.plans) {
      await addReserve(ctx.db, ctx.wedding.id, { contactId: id, eventId: p.eventId, adults: p.add.adult, children: p.add.child, priority: 0, note: null });
    }
    return redirect(`/admin/guests/${id}?saved=reserved`);
  }
  await applySeatPlans(ctx.db, ctx.wedding.id, id, r.value.hostGroupId, seats.plans);
  return redirect(`/admin/guests/${id}?saved=created`);
}

// ---------------------------------------------------------------------------
// Overview and Reserve List
// ---------------------------------------------------------------------------

/** Every guest with their replies, for the hosts to keep before the 30-day purge. Contains phone numbers. */
async function guestsExport(ctx: Ctx): Promise<Response> {
  const [all, evs] = await Promise.all([listGuests(ctx.db, ctx.wedding.id), listEvents(ctx.db, ctx.wedding.id)]);
  const csv = guestsCsv(all, evs.map((e) => ({ id: e.id, name: eventName(e.name_i18n, ctx.wedding) })));
  return new Response(csv, {
    headers: {
      ...HEADERS,
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="guests-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}

async function seatingPost(ctx: Ctx, form: FormData): Promise<Response> {
  const v = String(form.get("children") ?? "own");
  const ok = await setChildrenSeating(ctx.db, ctx.wedding.id, String(form.get("occasion") ?? ""), v === "own" ? null : v);
  if (!ok) return htmlResponse(messagePage("Not saved", "That hall isn't part of this Occasion."), 422);
  return redirect("/admin/caterer?saved=seating");
}

/** How many actually came to an Event, entered by the hosts once it has started (blank clears it). */
async function attendedPost(ctx: Ctx, eventId: string, form: FormData): Promise<Response> {
  const v = String(form.get("attended") ?? "").trim();
  if (v !== "" && !/^\d{1,6}$/.test(v)) return htmlResponse(messagePage("Not saved", "Enter how many came as a whole number."), 422);
  const r = await ctx.db
    .prepare("UPDATE event SET attended = ? WHERE id = ? AND wedding_id = ? AND starts_at <= unixepoch()")
    .bind(v === "" ? null : Number(v), eventId, ctx.wedding.id)
    .run();
  if (!r.meta.changes) return htmlResponse(messagePage("Not saved", "You can enter this once the Event has started."), 422);
  return redirect("/admin?saved=attended");
}

async function overview(ctx: Ctx, flash?: string): Promise<Response> {
  const [stats, entries, households] = await Promise.all([
    eventStats(ctx.db, ctx.wedding.id),
    reserveEntries(ctx.db, ctx.wedding.id),
    householdCount(ctx.db, ctx.wedding.id),
  ]);
  const waiting = new Map<string, number>();
  for (const r of entries) waiting.set(r.event_id, (waiting.get(r.event_id) ?? 0) + 1);
  return htmlResponse(overviewPage(ctx.shell("overview"), stats, now(), waiting, flash, households));
}

async function reserveGet(ctx: Ctx, url: URL | null, error?: string, status = 200): Promise<Response> {
  const [stats, entries, all] = await Promise.all([eventStats(ctx.db, ctx.wedding.id), reserveEntries(ctx.db, ctx.wedding.id), listGuests(ctx.db, ctx.wedding.id)]);
  const contacts = all.map((g) => ({ id: g.id, name: g.name, invitedTo: g.invitations.map((i) => i.eventId) }));
  return htmlResponse(
    reservePage(ctx.shell("reserve"), { stats, entries, contacts, now: now(), error }, url ? flashText(url.searchParams.get("saved")) : undefined),
    status,
  );
}

async function reserveAdd(ctx: Ctx, form: FormData): Promise<Response> {
  const n = (k: string, max: number) => {
    const v = String(form.get(k) ?? "0").trim();
    return /^\d{1,3}$/.test(v) && Number(v) <= max ? Number(v) : null;
  };
  const adults = n("adults", RESERVE_MAX_SEATS);
  const children = n("children", RESERVE_MAX_SEATS);
  const priority = n("priority", 999);
  if (adults === null || children === null || priority === null) return reserveGet(ctx, null, "Use whole numbers for Seats and order.", 422);
  if (adults + children === 0) return reserveGet(ctx, null, "Give them at least one Seat.", 422);
  const note = String(form.get("note") ?? "").trim().slice(0, 200) || null;
  const ok = await addReserve(ctx.db, ctx.wedding.id, {
    contactId: String(form.get("contact") ?? ""),
    eventId: String(form.get("event") ?? ""),
    adults,
    children,
    priority,
    note,
  });
  if (!ok) return reserveGet(ctx, null, "That guest is already invited to this Event. Change their Seats on their page instead.", 409);
  return redirect("/admin/reserve?saved=reserve-added");
}

async function reserveInvite(ctx: Ctx, entryId: string, form: FormData): Promise<Response> {
  const entry = (await reserveEntries(ctx.db, ctx.wedding.id)).find((r) => r.id === entryId);
  const ev = entry && (await listEvents(ctx.db, ctx.wedding.id)).find((e) => e.id === entry.event_id);
  if (!entry || !ev) return reserveGet(ctx, null, "That Reserve List entry no longer exists.", 404);
  const days = Number(form.get("days") ?? 3);
  const deadline = replyByFor(ev, now(), (REPLY_WINDOWS as readonly number[]).includes(days) ? days : 3);
  if (!deadline) return reserveGet(ctx, null, "This Event starts too soon to send a new invitation.", 422);
  const contactId = await inviteFromReserve(ctx.db, ctx.wedding.id, entryId, deadline.replyBy);
  if (!contactId) return reserveGet(ctx, null, "That guest was already invited to this Event.", 409);
  return redirect(`/admin/guests/${contactId}?saved=invited`);
}

async function caterer(ctx: Ctx, as: "csv" | "page", flash?: string): Promise<Response> {
  const [evs, occs, rows] = await Promise.all([listEvents(ctx.db, ctx.wedding.id), listOccasions(ctx.db, ctx.wedding.id), catererSeats(ctx.db, ctx.wedding.id)]);
  const events = evs.map((e) => ({ id: e.id, name: eventName(e.name_i18n, ctx.wedding), occasionId: e.occasion_id }));
  const seats = rows.map((s) => ({ ...s, eventName: eventName(s.name_i18n, ctx.wedding) }));
  const groups = cateringPlan(
    events,
    occs.map((o) => ({ id: o.id, name: eventName(o.name_i18n, ctx.wedding), childrenSeating: o.children_seating })),
    seats,
  );
  if (as === "page") return htmlResponse(catererPage(ctx.shell("caterer"), { groups, events, seats }, flash));
  const csv = catererCsv(groups, seats);
  return new Response(csv, {
    headers: {
      ...HEADERS,
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="caterer-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}

// ---------------------------------------------------------------------------
// Design
// ---------------------------------------------------------------------------

function parseI18n(json: string | null): I18nMap {
  try {
    const v: unknown = json ? JSON.parse(json) : {};
    return v && typeof v === "object" ? (v as I18nMap) : {};
  } catch {
    return {};
  }
}

/** The Invite Card's text: the Design's Wording in the Wedding's default language, and the Events' date span. */
async function cardFor(ctx: Ctx, design: Design) {
  const lang = ctx.wedding.default_lang;
  const evs = await listEvents(ctx.db, ctx.wedding.id);
  let dates = "";
  if (evs.length) {
    const first = new Date(Math.min(...evs.map((e) => e.starts_at)) * 1000);
    const last = new Date(Math.max(...evs.map((e) => e.starts_at)) * 1000);
    try {
      dates = new Intl.DateTimeFormat(lang, { timeZone: ctx.wedding.timezone, day: "numeric", month: "long", year: "numeric" }).formatRange(first, last);
    } catch {
      dates = "";
    }
  }
  return cardSpec(design, lang, dir(lang) === "rtl", t(lang, "pageTitle"), dates);
}

async function designGet(ctx: Ctx, url: URL | null, errors: Record<string, string> = {}, status = 200): Promise<Response> {
  const row = await weddingDesign(ctx.db, ctx.wedding.id);
  const design = parseDesign(row?.design);
  return htmlResponse(
    designPage(
      ctx.shell("design"),
      {
        design,
        greeting: parseI18n(row?.greeting_i18n ?? null),
        languages: languagesOf(ctx.wedding),
        errors,
        uploads: Boolean(ctx.env.MEDIA),
        card: await cardFor(ctx, design),
      },
      url ? flashText(url.searchParams.get("saved")) : errors.image,
    ),
    status,
    { "content-security-policy": DESIGN_PAGE_CSP },
  );
}

/** Save the Invite Card the Design page drew (PNG only) as the link preview. */
async function cardPost(ctx: Ctx, request: Request): Promise<Response> {
  const bucket = ctx.env.MEDIA;
  if (!bucket) return new Response("Uploads aren't switched on", { status: 503 });
  const file = (await request.formData()).get("card");
  if (!(file instanceof File) || file.size === 0 || file.size > MEDIA_MAX_BYTES) return new Response("Bad card", { status: 422 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (sniffImage(bytes) !== "image/png") return new Response("Card must be a PNG", { status: 415 });
  const key = mediaKey(ctx.wedding.id, "image/png");
  await bucket.put(key, bytes, { httpMetadata: { contentType: "image/png" } });
  const previous = await setDesignImage(ctx.db, ctx.wedding.id, { key, type: "image/png" }, "card");
  if (previous) await bucket.delete(previous.key);
  return redirect("/admin/design?saved=card");
}

/** Which languages guests can switch between, and the main one. */
async function languagesPost(ctx: Ctx, form: FormData): Promise<Response> {
  const chosen = UI_LANGS.filter((l) => form.getAll("languages").includes(l));
  const main = String(form.get("default") ?? "");
  if (!chosen.length) return designGet(ctx, null, { image: "Choose at least one language." }, 422);
  if (!chosen.includes(main)) return designGet(ctx, null, { image: "The main language must be one of those ticked." }, 422);
  await ctx.db.prepare("UPDATE wedding SET languages = ?, default_lang = ? WHERE id = ?").bind(JSON.stringify(chosen), main, ctx.wedding.id).run();
  return redirect("/admin/design?saved=languages");
}

/** Switch to a Template's look, keeping the Wording, monogram and images. */
async function templatePost(ctx: Ctx, form: FormData): Promise<Response> {
  const key = form.get("template");
  if (!isTemplate(key)) return new Response("Unknown template", { status: 422 });
  const row = await weddingDesign(ctx.db, ctx.wedding.id);
  await saveDesign(ctx.db, ctx.wedding.id, applyTemplate(parseDesign(row?.design), key), parseI18n(row?.greeting_i18n ?? null));
  return redirect("/admin/design?saved=template");
}

async function cardRemove(ctx: Ctx): Promise<Response> {
  const previous = await setDesignImage(ctx.db, ctx.wedding.id, null, "card");
  if (previous && ctx.env.MEDIA) await ctx.env.MEDIA.delete(previous.key);
  return redirect("/admin/design?saved=card-removed");
}

/** Upload the Design's image to R2. The type is read from the bytes; the old object is deleted. */
async function imagePost(ctx: Ctx, request: Request): Promise<Response> {
  const bucket = ctx.env.MEDIA;
  if (!bucket) return designGet(ctx, null, { image: "Image uploads aren't switched on for this site yet." }, 503);
  if (Number(request.headers.get("content-length") ?? 0) > MEDIA_MAX_BYTES + 64 * 1024) {
    return designGet(ctx, null, { image: "That image is over 2 MB. Please use a smaller one." }, 413);
  }
  const file = (await request.formData()).get("image");
  if (!(file instanceof File) || file.size === 0) return designGet(ctx, null, { image: "Choose an image to upload." }, 422);
  if (file.size > MEDIA_MAX_BYTES) return designGet(ctx, null, { image: "That image is over 2 MB. Please use a smaller one." }, 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImage(bytes);
  if (!type) return designGet(ctx, null, { image: "Use a JPEG, PNG or WebP image." }, 415);
  const key = mediaKey(ctx.wedding.id, type);
  await bucket.put(key, bytes, { httpMetadata: { contentType: type } });
  const previous = await setDesignImage(ctx.db, ctx.wedding.id, { key, type });
  if (previous) await bucket.delete(previous.key);
  return redirect("/admin/design?saved=image");
}

async function imageRemove(ctx: Ctx): Promise<Response> {
  const previous = await setDesignImage(ctx.db, ctx.wedding.id, null);
  if (previous && ctx.env.MEDIA) await ctx.env.MEDIA.delete(previous.key);
  return redirect("/admin/design?saved=image-removed");
}

async function designPost(ctx: Ctx, form: FormData): Promise<Response> {
  const languages = languagesOf(ctx.wedding);
  const current = parseDesign((await weddingDesign(ctx.db, ctx.wedding.id))?.design);
  const { design, greeting, errors } = designFromForm(form, languages, current);
  if (Object.keys(errors).length) {
    return htmlResponse(
      designPage(
        ctx.shell("design"),
        { design, greeting, languages, errors, uploads: Boolean(ctx.env.MEDIA), card: await cardFor(ctx, current) },
        "Some text is too long. See below.",
      ),
      422,
      { "content-security-policy": DESIGN_PAGE_CSP },
    );
  }
  await saveDesign(ctx.db, ctx.wedding.id, design, greeting);
  return redirect("/admin/design?saved=design");
}

/** The guest page for a made-up guest, with the Design from the query string (unsaved) or as saved. */
async function designPreview(ctx: Ctx, request: Request, url: URL): Promise<Response> {
  const languages = languagesOf(ctx.wedding);
  const lang = uiLang(url, request.headers.get("accept-language"));
  const data = await previewData(ctx.db, ctx.wedding.id, lang === "ar" ? "اسم الضيف" : "Guest Name");
  if (!data) return htmlResponse(messagePage("Not found", "This wedding no longer exists."), 404);
  const template = url.searchParams.get("template");
  const unsaved = url.searchParams.has("palette");
  const fromQuery = designFromForm(url.searchParams, languages, parseDesign(data.wedding.design));
  if (isTemplate(template)) fromQuery.design = applyTemplate(parseDesign(data.wedding.design), template);
  if (unsaved) data.wedding.greeting_i18n = JSON.stringify(fromQuery.greeting);
  const base = new URL(url);
  base.searchParams.delete("lang");
  const html = personalPage(data, {
    lang: languages.includes(lang) ? lang : ctx.wedding.default_lang,
    languages,
    token: "preview",
    state: formStateFromDb(data.invitations, data.seats),
    errors: {},
    saved: false,
    now: now(),
    design: unsaved || isTemplate(template) ? fromQuery.design : parseDesign(data.wedding.design),
    base: base.pathname + base.search,
  });
  const what = isTemplate(template) ? `the ${TEMPLATES[template].label} template with your wording` : unsaved ? "your unsaved Design" : "your saved Design";
  const banner = `<p class="note" role="note">Preview of ${what}, with a made-up guest. Replies here aren't saved. <a href="/admin/design">Back to Design</a></p>`;
  return htmlResponse(html.replace("<main>", `<main>${banner}`));
}
