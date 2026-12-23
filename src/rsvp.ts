// RSVP form logic, kept free of D1 and HTML so it can be unit-tested with node --test.
// Terms follow GLOSSARY.md: an Invitation has Seats; a named Seat is an Attendee.

import type { StringKey } from "./i18n.ts";

export const DIETARY_FLAGS = ["vegetarian", "nuts", "gluten"] as const;
export type DietaryFlag = (typeof DIETARY_FLAGS)[number];

export const LIMITS = { name: 100, note: 300, message: 1000 } as const;

export type SeatRow = {
  id: string;
  invitation_id: string;
  kind: "adult" | "child";
  status: "unanswered" | "confirmed" | "released";
  released_reason: "contact" | "host" | "declined" | "headcount_lock" | null;
  attendee_name: string | null;
  is_lap_infant: number;
  dietary_flags: string | null;
  dietary_note: string | null;
  dietary_consent_at: number | null;
};

export type InvitationRow = {
  id: string;
  status: "pending" | "responded" | "declined";
  needs_reconfirm: number;
  message_to_couple: string | null;
  headcount_lock_at: number;
  locked_at: number | null;
};

export type SeatForm = { coming: boolean; name: string; flags: DietaryFlag[]; note: string; infant: boolean };
export type InvitationForm = { choice: "accept" | "decline" | null; message: string; seats: Record<string, SeatForm> };
export type FormState = { invitations: Record<string, InvitationForm>; consent: boolean };

/** Field name → UI string key of the error to show beside it. */
export type Errors = Record<string, StringKey>;

export type SeatUpdate = {
  seatId: string;
  invitationId: string;
  status: "confirmed" | "released";
  releasedReason: "contact" | "declined" | null;
  name: string | null;
  infant: boolean;
  flags: DietaryFlag[] | null;
  note: string | null;
  consentAt: number | null;
};

export type InvitationUpdate = {
  invitationId: string;
  status: "responded" | "declined";
  message: string | null;
  respondedAt: number;
};

export type Plan = { seats: SeatUpdate[]; invitations: InvitationUpdate[] };

/** Form field names, shared by the view and the parser. */
export const field = {
  choice: (inv: string) => `r.${inv}`,
  message: (inv: string) => `m.${inv}`,
  /** How many adult / child Seats are coming (the guest-count dropdowns). */
  adults: (inv: string) => `na.${inv}`,
  children: (inv: string) => `nc.${inv}`,
  /** Per-Seat checkbox: the form before the dropdowns; still read if a count is missing. */
  coming: (seat: string) => `c.${seat}`,
  name: (seat: string) => `n.${seat}`,
  flags: (seat: string) => `d.${seat}`,
  note: (seat: string) => `t.${seat}`,
  infant: (seat: string) => `i.${seat}`,
  consent: "consent",
};

/** Replies are open until the Headcount Lock. */
export function isOpen(inv: InvitationRow, now: number): boolean {
  return inv.locked_at === null && now < inv.headcount_lock_at;
}

/** Seats the Contact may still see and answer: not taken back by the host or the Headcount Lock. */
export function visibleSeats(seats: SeatRow[], invitationId: string): SeatRow[] {
  return seats.filter(
    (s) =>
      s.invitation_id === invitationId &&
      !(s.status === "released" && (s.released_reason === "host" || s.released_reason === "headcount_lock")),
  );
}

/**
 * The order Seats are shown and filled: adults, then children; within each kind, confirmed Seats first.
 * The guest-count dropdowns confirm the first N of each kind in this order, so the view and the parser must agree.
 */
export function orderedSeats(seats: SeatRow[], invitationId: string): SeatRow[] {
  const rank = (s: SeatRow) => (s.kind === "adult" ? 0 : 2) + (s.status === "confirmed" ? 0 : 1);
  return visibleSeats(seats, invitationId)
    .map((s, i) => ({ s, i }))
    .sort((a, b) => rank(a.s) - rank(b.s) || a.i - b.i)
    .map((x) => x.s);
}

function parseFlags(json: string | null): DietaryFlag[] {
  if (!json) return [];
  try {
    const v: unknown = JSON.parse(json);
    return Array.isArray(v) ? v.filter((f): f is DietaryFlag => (DIETARY_FLAGS as readonly string[]).includes(f)) : [];
  } catch {
    return [];
  }
}

/** What the form shows before the Contact touches it: their saved RSVP, or sensible defaults. */
export function formStateFromDb(invitations: InvitationRow[], seats: SeatRow[]): FormState {
  const state: FormState = { invitations: {}, consent: seats.some((s) => s.dietary_consent_at !== null) };
  for (const inv of invitations) {
    const mine = orderedSeats(seats, inv.id);
    const form: InvitationForm = {
      choice: inv.status === "responded" ? "accept" : inv.status === "declined" ? "decline" : null,
      message: inv.message_to_couple ?? "",
      seats: {},
    };
    mine.forEach((s, i) => {
      form.seats[s.id] = {
        // Unanswered: pre-tick only the first Seat, so nobody confirms a whole allocation by accident.
        coming: s.status === "confirmed" || (inv.status === "pending" && i === 0),
        name: s.attendee_name ?? "",
        flags: parseFlags(s.dietary_flags),
        note: s.dietary_note ?? "",
        infant: s.is_lap_infant === 1,
      };
    });
    state.invitations[inv.id] = form;
  }
  return state;
}

type FormLike = { get(name: string): string | null | File; getAll(name: string): (string | File)[] };

const text = (form: FormLike, name: string): string => {
  const v = form.get(name);
  return typeof v === "string" ? v.trim() : "";
};

/** Read a submission against the Invitations the Contact actually holds; unknown fields are ignored. */
export function formStateFromSubmission(form: FormLike, invitations: InvitationRow[], seats: SeatRow[]): FormState {
  const state: FormState = { invitations: {}, consent: text(form, field.consent) === "1" };
  for (const inv of invitations) {
    const choice = text(form, field.choice(inv.id));
    const f: InvitationForm = {
      choice: choice === "accept" || choice === "decline" ? choice : null,
      message: text(form, field.message(inv.id)),
      seats: {},
    };
    const count = (name: string) => {
      const v = text(form, name);
      return /^\d{1,2}$/.test(v) ? Number(v) : null;
    };
    const counts = { adult: count(field.adults(inv.id)), child: count(field.children(inv.id)) };
    const seen = { adult: 0, child: 0 };
    for (const s of orderedSeats(seats, inv.id)) {
      const index = seen[s.kind]++;
      const n = counts[s.kind];
      f.seats[s.id] = {
        coming: n !== null ? index < n : text(form, field.coming(s.id)) === "1",
        name: text(form, field.name(s.id)),
        flags: form
          .getAll(field.flags(s.id))
          .filter((x): x is DietaryFlag => typeof x === "string" && (DIETARY_FLAGS as readonly string[]).includes(x)),
        note: text(form, field.note(s.id)),
        infant: s.kind === "child" && text(form, field.infant(s.id)) === "1",
      };
    }
    state.invitations[inv.id] = f;
  }
  return state;
}

/**
 * Validate a submitted FormState and turn it into the updates to write.
 * Invitations with no choice made are left untouched, and so are locked ones unless a host is replying.
 */
export function plan(
  state: FormState,
  invitations: InvitationRow[],
  seats: SeatRow[],
  now: number,
  opts: { host?: boolean } = {},
): { ok: true; plan: Plan } | { ok: false; errors: Errors } {
  const errors: Errors = {};
  const out: Plan = { seats: [], invitations: [] };

  for (const inv of invitations) {
    const f = state.invitations[inv.id];
    // Hosts may change an RSVP after the Headcount Lock; Contacts may not.
    if (!f || !f.choice || (!opts.host && !isOpen(inv, now))) continue;
    if (f.message.length > LIMITS.message) errors[field.message(inv.id)] = "errTooLong";
    const mine = orderedSeats(seats, inv.id);

    if (f.choice === "decline") {
      for (const s of mine) out.seats.push(released(s, "declined"));
      out.invitations.push({ invitationId: inv.id, status: "declined", message: f.message || null, respondedAt: now });
      continue;
    }

    let coming = 0;
    for (const s of mine) {
      const sf = f.seats[s.id];
      if (!sf?.coming) {
        out.seats.push(released(s, "contact"));
        continue;
      }
      coming++;
      const hasDiet = sf.flags.length > 0 || sf.note !== "";
      if (sf.name.length > LIMITS.name) errors[field.name(s.id)] = "errTooLong";
      if (sf.note.length > LIMITS.note) errors[field.note(s.id)] = "errTooLong";
      if (hasDiet && !sf.name) errors[field.name(s.id)] = "errNameForDiet";
      if (hasDiet && !state.consent) errors[field.consent] = "errConsent";
      out.seats.push({
        seatId: s.id,
        invitationId: inv.id,
        status: "confirmed",
        releasedReason: null,
        name: sf.name || null,
        infant: s.kind === "child" && sf.infant,
        flags: hasDiet ? sf.flags : null,
        note: hasDiet && sf.note ? sf.note : null,
        consentAt: hasDiet ? now : null,
      });
    }
    if (coming === 0) errors[field.choice(inv.id)] = "errPickOne";
    out.invitations.push({ invitationId: inv.id, status: "responded", message: f.message || null, respondedAt: now });
  }

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, plan: out };
}

function released(s: SeatRow, reason: "contact" | "declined"): SeatUpdate {
  return {
    seatId: s.id,
    invitationId: s.invitation_id,
    status: "released",
    releasedReason: reason,
    name: null,
    infant: false,
    flags: null,
    note: null,
    consentAt: null,
  };
}
