// The Reserve List (GLOSSARY.md): Contacts the hosts would invite to an Event if Seats free up.
// Hosts-only; guests never see it. Nothing is automatic: the Overview prompts when Seats are free,
// and a host chooses whom to invite.

import { token, uuidv7 } from "./ids.ts";
import type { Db } from "./sql.ts";

export type ReserveEntry = {
  id: string;
  contact_id: string;
  display_name: string;
  phone_e164: string | null;
  event_id: string;
  priority: number;
  adults: number;
  children: number;
  note: string | null;
};

export const RESERVE_MAX_SEATS = 20;
export const REPLY_WINDOWS = [2, 3, 5, 7] as const;

export async function reserveEntries(db: Db, weddingId: string): Promise<ReserveEntry[]> {
  const { results } = await db
    .prepare(
      `SELECT r.id, r.contact_id, c.display_name, c.phone_e164, r.event_id, r.priority, r.adults, r.children, r.note
         FROM reserve_entry r
         JOIN contact c ON c.id = r.contact_id
         JOIN event e ON e.id = r.event_id
        WHERE r.wedding_id = ?
        ORDER BY e.starts_at, e.sort_order, r.priority, r.created_at, r.id`,
    )
    .bind(weddingId)
    .all<ReserveEntry>();
  return results;
}

export type NewReserveEntry = { contactId: string; eventId: string; adults: number; children: number; priority: number; note: string | null };

/**
 * Put a Contact on an Event's Reserve List, or update their entry. Refused (false) when the Contact or
 * Event isn't this Wedding's, or the Contact is already invited to the Event.
 */
export async function addReserve(db: Db, weddingId: string, e: NewReserveEntry): Promise<boolean> {
  const r = await db
    .prepare(
      `INSERT INTO reserve_entry (id, wedding_id, contact_id, event_id, priority, adults, children, note)
       SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8
        WHERE EXISTS (SELECT 1 FROM contact WHERE id = ?3 AND wedding_id = ?2)
          AND EXISTS (SELECT 1 FROM event WHERE id = ?4 AND wedding_id = ?2)
          AND NOT EXISTS (SELECT 1 FROM invitation WHERE contact_id = ?3 AND event_id = ?4)
       ON CONFLICT (contact_id, event_id) DO UPDATE
          SET priority = excluded.priority, adults = excluded.adults, children = excluded.children, note = excluded.note`,
    )
    .bind(uuidv7(), weddingId, e.contactId, e.eventId, e.priority, e.adults, e.children, e.note)
    .run();
  return r.meta.changes > 0;
}

export async function removeReserve(db: Db, weddingId: string, id: string): Promise<void> {
  await db.prepare("DELETE FROM reserve_entry WHERE id = ? AND wedding_id = ?").bind(id, weddingId).run();
}

/**
 * The reply deadline for an Invitation sent from the Reserve List now: none of its own while the Event's
 * Headcount Lock is still ahead, else `days` from now but at least an hour before the Event starts.
 * Null when it's too late to invite.
 */
export function replyByFor(
  ev: { headcount_lock_at: number; locked_at: number | null; starts_at: number },
  now: number,
  days: number,
): { replyBy: number | null } | null {
  if (ev.locked_at === null && now < ev.headcount_lock_at) return { replyBy: null };
  const latest = ev.starts_at - 3600;
  if (latest <= now) return null;
  return { replyBy: Math.min(now + days * 86400, latest) };
}

/**
 * Invite from the Reserve List: one transaction creates the Invitation with the entry's Seats and removes
 * the entry. Returns the Contact's id, or null when the entry is gone or the Contact was invited meanwhile.
 */
export async function inviteFromReserve(db: Db, weddingId: string, entryId: string, replyBy: number | null): Promise<string | null> {
  const entry = await db
    .prepare("SELECT contact_id, event_id, adults, children FROM reserve_entry WHERE id = ? AND wedding_id = ?")
    .bind(entryId, weddingId)
    .first<{ contact_id: string; event_id: string; adults: number; children: number }>();
  if (!entry) return null;
  const inv = uuidv7();
  const [created] = await db.batch([
    db
      .prepare(
        `INSERT INTO invitation (id, wedding_id, contact_id, event_id, checkin_code, reply_by)
         SELECT ?1, ?2, contact_id, event_id, ?3, ?4 FROM reserve_entry WHERE id = ?5 AND wedding_id = ?2
            AND NOT EXISTS (SELECT 1 FROM invitation i WHERE i.contact_id = reserve_entry.contact_id AND i.event_id = reserve_entry.event_id)`,
      )
      .bind(inv, weddingId, token(18), replyBy, entryId),
    ...(["adult", "child"] as const).flatMap((kind) =>
      Array.from({ length: kind === "adult" ? entry.adults : entry.children }, () =>
        db
          .prepare("INSERT INTO seat (id, invitation_id, kind) SELECT ?1, ?2, ?3 WHERE EXISTS (SELECT 1 FROM invitation WHERE id = ?2)")
          .bind(uuidv7(), inv, kind),
      ),
    ),
    db.prepare("DELETE FROM reserve_entry WHERE id = ? AND wedding_id = ?").bind(entryId, weddingId),
  ]);
  return created.meta.changes > 0 ? entry.contact_id : null;
}

/** Seats an Event can still give: capacity minus Seats held. Null without a capacity. */
export function freeSeats(e: { capacity: number | null; allocated: number }): number | null {
  return e.capacity === null ? null : Math.max(0, e.capacity - e.allocated);
}

/** Whether the Overview should prompt to invite from an Event's Reserve List. */
export function reservePrompt(e: { capacity: number | null; allocated: number; released_at_lock: number }, waiting: number): boolean {
  if (waiting === 0) return false;
  const free = freeSeats(e);
  return free === null ? e.released_at_lock > 0 : free > 0;
}
