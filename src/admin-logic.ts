// Pure admin logic: Seat allocation changes, guest-list filtering and the caterer export. No D1, no HTML.

import { DIETARY_FLAGS, type SeatRow } from "./rsvp.ts";

export const MAX_SEATS_PER_KIND = 30;

export type SeatChange =
  | { ok: true; add: { adult: number; child: number }; remove: string[]; deleteInvitation: boolean }
  | { ok: false; error: string };

/**
 * Change an Invitation's allocation to `adults`/`children` Seats.
 * Growing adds unanswered Seats. Shrinking removes unanswered Seats first, then ones the Contact released.
 * Confirmed Seats are never removed here: change the RSVP first. 0/0 removes the Invitation itself.
 */
export function seatChange(seats: SeatRow[], adults: number, children: number): SeatChange {
  for (const n of [adults, children]) {
    if (!Number.isInteger(n) || n < 0 || n > MAX_SEATS_PER_KIND) return { ok: false, error: `Seat counts must be 0–${MAX_SEATS_PER_KIND}.` };
  }
  // Seats taken back by the host or the Headcount Lock no longer count towards the allocation.
  const allocated = seats.filter((s) => !(s.status === "released" && (s.released_reason === "host" || s.released_reason === "headcount_lock")));
  const add = { adult: 0, child: 0 };
  const remove: string[] = [];
  for (const [kind, target] of [
    ["adult", adults],
    ["child", children],
  ] as const) {
    const mine = allocated.filter((s) => s.kind === kind);
    if (target >= mine.length) {
      add[kind] = target - mine.length;
      continue;
    }
    const removable = [...mine.filter((s) => s.status === "unanswered"), ...mine.filter((s) => s.status === "released")];
    const needed = mine.length - target;
    if (removable.length < needed) {
      const confirmed = mine.length - removable.length;
      return {
        ok: false,
        error: `${confirmed} ${kind} Seat${confirmed === 1 ? " is" : "s are"} confirmed, so this can't go below ${confirmed}. Change the reply first.`,
      };
    }
    remove.push(...removable.slice(0, needed).map((s) => s.id));
  }
  return { ok: true, add, remove, deleteInvitation: adults === 0 && children === 0 };
}

/** "3" → 3; "" → 0; anything else → NaN (rejected by seatChange). */
export const seatCount = (raw: string | null | undefined): number => {
  const s = (raw ?? "").trim();
  if (s === "") return 0;
  return /^\d{1,2}$/.test(s) ? Number(s) : Number.NaN;
};

// ---------------------------------------------------------------------------
// Guest list
// ---------------------------------------------------------------------------

export type GuestInvitation = {
  invitationId: string;
  eventId: string;
  status: "pending" | "responded" | "declined";
  needsReconfirm: boolean;
  hostGroup: string | null;
  /** Seats the Invitation offers (its allowance), whether or not answered. */
  allocated: number;
  confirmed: number;
};

export type Guest = {
  id: string;
  name: string;
  phone: string | null;
  lang: string;
  notes: string | null;
  invitations: GuestInvitation[];
};

export type GuestFilter = { event?: string; group?: string; status?: string; q?: string };

export const STATUS_FILTERS = ["pending", "responded", "declined", "reconfirm"] as const;

function invitationMatches(i: GuestInvitation, f: GuestFilter): boolean {
  if (f.event && i.eventId !== f.event) return false;
  if (f.group && i.hostGroup !== f.group) return false;
  if (f.status === "reconfirm") return i.needsReconfirm;
  if (f.status && i.status !== f.status) return false;
  return true;
}

/** A guest matches when one of their Invitations matches every Invitation filter, and the search matches. */
export function filterGuests(guests: Guest[], f: GuestFilter): Guest[] {
  const q = (f.q ?? "").trim().toLowerCase();
  const digits = q.replace(/\D/g, "");
  const invFilters = Boolean(f.event || f.group || f.status);
  return guests.filter((g) => {
    if (q && !g.name.toLowerCase().includes(q) && !(digits.length >= 3 && (g.phone ?? "").includes(digits))) return false;
    return !invFilters || g.invitations.some((i) => invitationMatches(i, f));
  });
}

// ---------------------------------------------------------------------------
// Caterer export
// ---------------------------------------------------------------------------

export type CatererSeat = {
  eventId: string;
  eventName: string;
  kind: "adult" | "child";
  attendeeName: string | null;
  isLapInfant: number;
  dietaryFlags: string | null;
  dietaryNote: string | null;
  changedAfterLock: number;
};

export type CateringEvent = { id: string; name: string; occasionId: string | null };
export type CateringOccasion = { id: string; name: string; childrenSeating: string | null };

/** Where an Occasion's children sit: with their own Invitation's hall, all in one of its halls, or apart. */
export type ChildrenSeating = { kind: "own" } | { kind: "hall"; eventId: string } | { kind: "separate" };

export function childrenSeating(occasion: CateringOccasion, events: CateringEvent[]): ChildrenSeating {
  const v = occasion.childrenSeating;
  if (v === "separate") return { kind: "separate" };
  if (v && events.some((e) => e.id === v && e.occasionId === occasion.id)) return { kind: "hall", eventId: v };
  return { kind: "own" };
}

/** Confirmed people in one place. Lap infants sit on a lap and need no meal; every other child does. */
export type Count = { adults: number; children: number; infants: number; meals: number; late: number };
export type Place = Count & { name: string };
/** One Occasion (its halls, plus a children's area if it has one), or one Event without an Occasion. */
export type CateringGroup = { id: string; name: string; occasion: boolean; seating: ChildrenSeating; places: Place[]; total: Count };

const zero = (): Count => ({ adults: 0, children: 0, infants: 0, meals: 0, late: 0 });

function add(c: Count, s: CatererSeat): void {
  if (s.kind === "adult") c.adults++;
  else if (s.isLapInfant) c.infants++;
  else c.children++;
  if (!(s.kind === "child" && s.isLapInfant)) c.meals++;
  if (s.changedAfterLock) c.late++;
}

/** Confirmed headcount by Occasion and by the place each person actually sits, for the caterer. */
export function cateringPlan(events: CateringEvent[], occasions: CateringOccasion[], seats: CatererSeat[]): CateringGroup[] {
  const groups: CateringGroup[] = [];
  const seen = new Set<string>();
  for (const e of events) {
    const occ = e.occasionId ? occasions.find((o) => o.id === e.occasionId) : undefined;
    if (occ && seen.has(occ.id)) continue;
    const halls = occ ? events.filter((x) => x.occasionId === occ.id) : [e];
    const seating: ChildrenSeating = occ ? childrenSeating(occ, events) : { kind: "own" };
    const places: Place[] = halls.map((h) => ({ name: h.name, ...zero() }));
    const area: Place = { name: "Children's area", ...zero() };
    const total = zero();
    for (const s of seats) {
      const hall = halls.findIndex((h) => h.id === s.eventId);
      if (hall < 0) continue;
      let place = places[hall];
      if (s.kind === "child" && seating.kind === "hall") place = places[halls.findIndex((h) => h.id === seating.eventId)];
      if (s.kind === "child" && seating.kind === "separate") place = area;
      add(place, s);
      add(total, s);
    }
    if (seating.kind === "separate") places.push(area);
    if (occ) seen.add(occ.id);
    groups.push({ id: occ?.id ?? e.id, name: occ?.name ?? e.name, occasion: Boolean(occ), seating, places, total });
  }
  return groups;
}

const FLAG_LABELS: Record<(typeof DIETARY_FLAGS)[number], string> = {
  vegetarian: "Vegetarian",
  nuts: "Nut allergy",
  gluten: "Gluten-free",
};

const cell = (v: string | number) => {
  const s = String(v);
  // Quote, and defuse spreadsheet formulas (CSV injection) from guest-entered text.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** Confirmed headcount and meals by place, per Occasion, then every dietary note. No phone numbers or Contact details. */
export function catererCsv(groups: CateringGroup[], seats: CatererSeat[]): string {
  const row = (name: string, c: Count) => [name, c.adults, c.children, c.infants, c.meals, c.late].map(cell).join(",");
  const lines = [["Place", "Adults", "Children", "Lap infants (no meal)", "Meals", "Changed after lock"].join(",")];
  for (const g of groups) {
    if (g.places.length > 1) {
      for (const p of g.places) lines.push(row(`${g.name}: ${p.name}`, p));
      lines.push(row(`${g.name}: total`, g.total));
    } else {
      lines.push(row(g.name, g.total));
    }
  }
  lines.push("", ["Event", "Attendee", "Dietary needs", "Notes", "Changed after lock"].join(","));
  for (const s of seats) {
    if (!s.dietaryFlags && !s.dietaryNote) continue;
    lines.push([s.eventName, s.attendeeName ?? "", dietaryLabels(s.dietaryFlags).join("; "), s.dietaryNote ?? "", s.changedAfterLock ? "yes" : ""].map(cell).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}

export function dietaryLabels(json: string | null): string[] {
  try {
    return (JSON.parse(json ?? "[]") as string[]).map((f) => FLAG_LABELS[f as keyof typeof FLAG_LABELS] ?? f);
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Measuring the headcount chain
// ---------------------------------------------------------------------------

export type Outcome = {
  /** Share of all Seats offered that the Headcount Lock Released, 0–1; null before any were offered. */
  releasedShare: number | null;
  /** Confirmed people who didn't come, once the hosts entered how many came. */
  noShows: number | null;
  noShowShare: number | null;
  /** People who came beyond those Confirmed. */
  extra: number | null;
};

export function outcome(e: { offered: number; released_at_lock: number; confirmed: number; attended: number | null }): Outcome {
  const releasedShare = e.offered > 0 ? e.released_at_lock / e.offered : null;
  if (e.attended === null) return { releasedShare, noShows: null, noShowShare: null, extra: null };
  const noShows = Math.max(0, e.confirmed - e.attended);
  return {
    releasedShare,
    noShows,
    noShowShare: e.confirmed > 0 ? noShows / e.confirmed : null,
    extra: Math.max(0, e.attended - e.confirmed),
  };
}

// ---------------------------------------------------------------------------
// Guest list export (for the hosts to keep before the 30-day purge)
// ---------------------------------------------------------------------------

const REPLY: Record<GuestInvitation["status"], string> = { pending: "Not answered", responded: "Replied", declined: "Declined" };

/** One row per Contact: their details and, per Event, their reply and Confirmed / allocated Seats. */
export function guestsCsv(guests: Guest[], events: Array<{ id: string; name: string }>): string {
  const lines = [["Name", "Phone", "Language", "Side", "Notes", ...events.flatMap((e) => [`${e.name}: reply`, `${e.name}: confirmed`, `${e.name}: Seats`])].map(cell).join(",")];
  for (const g of guests) {
    const side = [...new Set(g.invitations.map((i) => i.hostGroup).filter(Boolean))].join("; ");
    const perEvent = events.flatMap((e) => {
      const i = g.invitations.find((x) => x.eventId === e.id);
      return i ? [REPLY[i.status], i.confirmed, i.allocated] : ["", "", ""];
    });
    lines.push([g.name, g.phone ?? "", g.lang, side, g.notes ?? "", ...perEvent].map(cell).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}
