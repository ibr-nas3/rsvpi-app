// D1 reads and writes for the admin. Every query is scoped to a Wedding the signed-in admin belongs to.

import type { CatererSeat, Guest, GuestInvitation } from "./admin-logic.ts";
import { loadForContact, type ContactRow, type PersonalData } from "./db.ts";
import { token, uuidv7 } from "./ids.ts";
import type { SeatRow } from "./rsvp.ts";

export type AdminWedding = { id: string; name: string; default_lang: string; languages: string; timezone: string };

export async function weddingsFor(db: D1Database, email: string): Promise<AdminWedding[]> {
  const { results } = await db
    .prepare(
      `SELECT w.id, w.name, w.default_lang, w.languages, w.timezone
         FROM wedding w JOIN wedding_admin a ON a.wedding_id = w.id
        WHERE a.email = ? AND w.purged_at IS NULL ORDER BY w.created_at`,
    )
    .bind(email)
    .all<AdminWedding>();
  return results;
}

export type EventRow = {
  id: string;
  occasion_id: string | null;
  name_i18n: string;
  starts_at: number;
  capacity: number | null;
  headcount_lock_at: number;
  locked_at: number | null;
};

export type EventStats = EventRow & {
  invitations: number;
  pending: number;
  declined: number;
  allocated: number;
  confirmed: number;
  confirmed_adults: number;
  confirmed_children: number;
  unanswered: number;
  dietary: number;
};

export async function events(db: D1Database, weddingId: string): Promise<EventRow[]> {
  const { results } = await db
    .prepare(
      `SELECT id, occasion_id, name_i18n, starts_at, capacity, headcount_lock_at, locked_at
         FROM event WHERE wedding_id = ? ORDER BY starts_at, sort_order`,
    )
    .bind(weddingId)
    .all<EventRow>();
  return results;
}

/** Headcounts per Event. "Allocated" counts Seats still held by an Invitation (not Released). */
export async function eventStats(db: D1Database, weddingId: string): Promise<EventStats[]> {
  const { results } = await db
    .prepare(
      `SELECT e.id, e.occasion_id, e.name_i18n, e.starts_at, e.capacity, e.headcount_lock_at, e.locked_at,
              count(DISTINCT i.id) AS invitations,
              count(DISTINCT CASE WHEN i.status = 'pending' THEN i.id END) AS pending,
              count(DISTINCT CASE WHEN i.status = 'declined' THEN i.id END) AS declined,
              coalesce(sum(s.status <> 'released'), 0) AS allocated,
              coalesce(sum(s.status = 'confirmed'), 0) AS confirmed,
              coalesce(sum(s.status = 'confirmed' AND s.kind = 'adult'), 0) AS confirmed_adults,
              coalesce(sum(s.status = 'confirmed' AND s.kind = 'child'), 0) AS confirmed_children,
              coalesce(sum(s.status = 'unanswered'), 0) AS unanswered,
              coalesce(sum(s.status = 'confirmed' AND (s.dietary_flags IS NOT NULL OR s.dietary_note IS NOT NULL)), 0) AS dietary
         FROM event e
         LEFT JOIN invitation i ON i.event_id = e.id
         LEFT JOIN seat s ON s.invitation_id = i.id
        WHERE e.wedding_id = ?
        GROUP BY e.id
        ORDER BY e.starts_at, e.sort_order`,
    )
    .bind(weddingId)
    .all<EventStats>();
  return results;
}

export async function hostGroups(db: D1Database, weddingId: string): Promise<Array<{ id: string; name: string }>> {
  const { results } = await db
    .prepare("SELECT id, name FROM host_group WHERE wedding_id = ? ORDER BY name")
    .bind(weddingId)
    .all<{ id: string; name: string }>();
  return results;
}

export async function guests(db: D1Database, weddingId: string): Promise<Guest[]> {
  const { results } = await db
    .prepare(
      `SELECT c.id, c.display_name, c.phone_e164, c.preferred_lang, c.host_notes,
              i.id AS invitation_id, i.event_id, i.status, i.needs_reconfirm, h.name AS host_group,
              -- The Invitation's allowance: Seats the Contact can still answer (not taken back by host or lock).
              coalesce(sum(NOT (s.status = 'released' AND s.released_reason IN ('host', 'headcount_lock'))), 0) AS allocated,
              coalesce(sum(s.status = 'confirmed'), 0) AS confirmed
         FROM contact c
         LEFT JOIN invitation i ON i.contact_id = c.id
         LEFT JOIN host_group h ON h.id = i.host_group_id
         LEFT JOIN seat s ON s.invitation_id = i.id
        WHERE c.wedding_id = ?
        GROUP BY c.id, i.id
        ORDER BY c.display_name COLLATE NOCASE, c.id`,
    )
    .bind(weddingId)
    .all<{
      id: string;
      display_name: string;
      phone_e164: string | null;
      preferred_lang: string;
      host_notes: string | null;
      invitation_id: string | null;
      event_id: string | null;
      status: GuestInvitation["status"] | null;
      needs_reconfirm: number | null;
      host_group: string | null;
      allocated: number;
      confirmed: number;
    }>();
  const byId = new Map<string, Guest>();
  for (const r of results) {
    let g = byId.get(r.id);
    if (!g) {
      g = { id: r.id, name: r.display_name, phone: r.phone_e164, lang: r.preferred_lang, notes: r.host_notes, invitations: [] };
      byId.set(r.id, g);
    }
    if (r.invitation_id && r.event_id && r.status) {
      g.invitations.push({
        invitationId: r.invitation_id,
        eventId: r.event_id,
        status: r.status,
        needsReconfirm: r.needs_reconfirm === 1,
        hostGroup: r.host_group,
        allocated: r.allocated,
        confirmed: r.confirmed,
      });
    }
  }
  return [...byId.values()];
}

export type ContactDetail = {
  contact: ContactRow & { phone_e164: string | null; host_notes: string | null; personal_token: string };
  data: PersonalData;
  hostGroupId: string | null;
};

export async function contactDetail(db: D1Database, weddingId: string, contactId: string): Promise<ContactDetail | null> {
  const contact = await db
    .prepare(
      `SELECT id, wedding_id, display_name, preferred_lang, phone_e164, host_notes, personal_token
         FROM contact WHERE id = ? AND wedding_id = ?`,
    )
    .bind(contactId, weddingId)
    .first<ContactDetail["contact"]>();
  if (!contact) return null;
  const data = await loadForContact(db, contact);
  if (!data) return null;
  const hg = await db
    .prepare("SELECT host_group_id FROM invitation WHERE contact_id = ? AND host_group_id IS NOT NULL LIMIT 1")
    .bind(contactId)
    .first<{ host_group_id: string }>();
  return { contact, data, hostGroupId: hg?.host_group_id ?? null };
}

export class ConflictError extends Error {}

const isUniquePhone = (e: unknown) => String((e as Error)?.message ?? e).includes("contact.wedding_id, contact.phone_e164");

export async function updateContact(
  db: D1Database,
  weddingId: string,
  contactId: string,
  c: { name: string; phone: string | null; lang: string; notes: string | null; hostGroupId: string | null },
): Promise<void> {
  try {
    await db.batch([
      db
        .prepare(
          `UPDATE contact SET display_name = ?1, phone_e164 = ?2, preferred_lang = ?3, host_notes = ?4, updated_at = unixepoch()
            WHERE id = ?5 AND wedding_id = ?6`,
        )
        .bind(c.name, c.phone, c.lang, c.notes, contactId, weddingId),
      db
        .prepare(
          `UPDATE invitation SET host_group_id = ?1, updated_at = unixepoch()
            WHERE contact_id = ?2 AND wedding_id = ?3
              AND (?1 IS NULL OR ?1 IN (SELECT id FROM host_group WHERE wedding_id = ?3))`,
        )
        .bind(c.hostGroupId, contactId, weddingId),
    ]);
  } catch (e) {
    if (isUniquePhone(e)) throw new ConflictError("Another guest already has this phone number.");
    throw e;
  }
}

export async function rotateToken(db: D1Database, weddingId: string, contactId: string): Promise<void> {
  await db
    .prepare("UPDATE contact SET personal_token = ?1, updated_at = unixepoch() WHERE id = ?2 AND wedding_id = ?3")
    .bind(token(), contactId, weddingId)
    .run();
}

export type SeatPlan = {
  eventId: string;
  invitationId: string | null;
  add: { adult: number; child: number };
  remove: string[];
  deleteInvitation: boolean;
};

/** Apply Seat allocation changes for one Contact atomically. */
export async function applySeatPlans(db: D1Database, weddingId: string, contactId: string, hostGroupId: string | null, plans: SeatPlan[]): Promise<void> {
  const stmts: D1PreparedStatement[] = [];
  for (const p of plans) {
    if (p.deleteInvitation) {
      if (p.invitationId) {
        stmts.push(
          db
            .prepare(
              `DELETE FROM invitation WHERE id = ?1 AND contact_id = ?2 AND wedding_id = ?3
                 AND NOT EXISTS (SELECT 1 FROM seat WHERE invitation_id = ?1 AND status = 'confirmed')`,
            )
            .bind(p.invitationId, contactId, weddingId),
        );
      }
      continue;
    }
    let invId = p.invitationId;
    if (!invId) {
      invId = uuidv7();
      stmts.push(
        db
          .prepare(
            `INSERT INTO invitation (id, wedding_id, contact_id, event_id, host_group_id, checkin_code)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
          )
          .bind(invId, weddingId, contactId, p.eventId, hostGroupId, token(18)),
      );
    }
    for (const id of p.remove) {
      stmts.push(
        db
          .prepare(
            `DELETE FROM seat WHERE id = ?1 AND status <> 'confirmed'
               AND invitation_id IN (SELECT id FROM invitation WHERE id = ?2 AND contact_id = ?3)`,
          )
          .bind(id, invId, contactId),
      );
    }
    for (const kind of ["adult", "child"] as const) {
      for (let n = 0; n < p.add[kind]; n++) {
        stmts.push(db.prepare("INSERT INTO seat (id, invitation_id, kind) VALUES (?1, ?2, ?3)").bind(uuidv7(), invId, kind));
      }
    }
  }
  if (stmts.length) await db.batch(stmts);
}

export async function createGuest(
  db: D1Database,
  weddingId: string,
  g: { name: string; phone: string | null; lang: string; notes: string | null; hostGroupId: string | null },
): Promise<string> {
  const id = uuidv7();
  try {
    await db
      .prepare(
        `INSERT INTO contact (id, wedding_id, display_name, phone_e164, preferred_lang, host_notes, personal_token)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
      )
      .bind(id, weddingId, g.name, g.phone, g.lang, g.notes, token())
      .run();
  } catch (e) {
    if (isUniquePhone(e)) throw new ConflictError("Another guest already has this phone number.");
    throw e;
  }
  return id;
}

/** Confirmed Seats for the caterer, with no Contact details. */
export async function catererSeats(db: D1Database, weddingId: string): Promise<Array<Omit<CatererSeat, "eventName"> & { name_i18n: string }>> {
  const { results } = await db
    .prepare(
      `SELECT e.name_i18n, s.kind, s.attendee_name AS attendeeName, s.is_lap_infant AS isLapInfant,
              s.dietary_flags AS dietaryFlags, s.dietary_note AS dietaryNote,
              (e.locked_at IS NOT NULL AND s.updated_at > e.locked_at) AS changedAfterLock
         FROM seat s JOIN invitation i ON i.id = s.invitation_id JOIN event e ON e.id = i.event_id
        WHERE e.wedding_id = ? AND s.status = 'confirmed'
        ORDER BY e.starts_at, e.sort_order, s.kind, s.attendee_name`,
    )
    .bind(weddingId)
    .all<Omit<CatererSeat, "eventName"> & { name_i18n: string }>();
  return results;
}

export type { SeatRow };
