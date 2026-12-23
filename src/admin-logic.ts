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
  eventName: string;
  kind: "adult" | "child";
  attendeeName: string | null;
  isLapInfant: number;
  dietaryFlags: string | null;
  dietaryNote: string | null;
  changedAfterLock: number;
};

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

/** Confirmed headcount per Event, then every dietary note. No phone numbers, no Contact details. */
export function catererCsv(events: string[], seats: CatererSeat[]): string {
  const lines = [["Event", "Adults", "Children", "Of which lap infants", "Total", "Changed after lock"].join(",")];
  for (const name of events) {
    const mine = seats.filter((s) => s.eventName === name);
    const adults = mine.filter((s) => s.kind === "adult").length;
    const children = mine.filter((s) => s.kind === "child").length;
    const infants = mine.filter((s) => s.isLapInfant === 1).length;
    const late = mine.filter((s) => s.changedAfterLock === 1).length;
    lines.push([name, adults, children, infants, adults + children, late].map(cell).join(","));
  }
  lines.push("", ["Event", "Attendee", "Dietary needs", "Notes", "Changed after lock"].join(","));
  for (const s of seats) {
    if (!s.dietaryFlags && !s.dietaryNote) continue;
    let flags: string[] = [];
    try {
      flags = (JSON.parse(s.dietaryFlags ?? "[]") as string[]).map((f) => FLAG_LABELS[f as keyof typeof FLAG_LABELS] ?? f);
    } catch {
      /* ignore malformed */
    }
    lines.push([s.eventName, s.attendeeName ?? "", flags.join("; "), s.dietaryNote ?? "", s.changedAfterLock ? "yes" : ""].map(cell).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}
