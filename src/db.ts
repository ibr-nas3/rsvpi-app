// D1 reads and writes for the Personal Link page.

import type { InvitationRow, Plan, SeatRow } from "./rsvp.ts";

export type WeddingRow = {
  id: string;
  timezone: string;
  default_lang: string;
  languages: string;
  greeting_i18n: string | null;
  gift_enabled: number;
  gift_text_i18n: string | null;
  gift_url: string | null;
  /** JSON Design (src/design.ts); null means the default Theme and no extra Wording. */
  design: string | null;
  /** When the Wedding's last Event ends (or starts): its guests' data is deleted 30 days later (src/purge.ts). */
  last_event_end: number | null;
};

export type ContactRow = { id: string; wedding_id: string; display_name: string; preferred_lang: string };

export type InvitationView = InvitationRow & {
  event_id: string;
  occasion_id: string | null;
  name_i18n: string;
  details_i18n: string | null;
  starts_at: number;
  ends_at: number | null;
  venue_name: string | null;
  venue_address: string | null;
  maps_url: string | null;
  directions_i18n: string | null;
  children_note_i18n: string | null;
};

export type UpdateRow = {
  id: string;
  kind: "notify" | "reconfirm";
  message_i18n: string;
  created_at: number;
  event_id: string | null;
  occasion_id: string | null;
};

export type PersonalData = {
  contact: ContactRow;
  wedding: WeddingRow;
  invitations: InvitationView[];
  seats: SeatRow[];
  updates: UpdateRow[];
};

export async function loadPersonal(db: D1Database, token: string): Promise<PersonalData | null> {
  const contact = await db
    .prepare("SELECT id, wedding_id, display_name, preferred_lang FROM contact WHERE personal_token = ?")
    .bind(token)
    .first<ContactRow>();
  return contact ? loadForContact(db, contact) : null;
}

/** Everything the RSVP form needs for one Contact. */
export async function loadForContact(db: D1Database, contact: ContactRow): Promise<PersonalData | null> {
  const [wedding, invitations, seats, updates] = await db.batch([
    db
      .prepare(
        `SELECT id, timezone, default_lang, languages, greeting_i18n, gift_enabled, gift_text_i18n, gift_url, design,
                (SELECT max(coalesce(e.ends_at, e.starts_at)) FROM event e WHERE e.wedding_id = wedding.id) AS last_event_end
           FROM wedding WHERE id = ? AND purged_at IS NULL`,
      )
      .bind(contact.wedding_id),
    // Venue fields on an Event override its Occasion's (ADR 0001).
    db
      .prepare(
        `SELECT i.id, i.status, i.needs_reconfirm, i.message_to_couple,
                e.id AS event_id, e.occasion_id, e.name_i18n, e.details_i18n, e.starts_at, e.ends_at,
                -- A Reserve List Invitation sent after the lock has its own deadline (reply_by).
                coalesce(i.reply_by, e.headcount_lock_at) AS headcount_lock_at,
                CASE WHEN i.reply_by IS NULL THEN e.locked_at END AS locked_at,
                coalesce(e.venue_name, o.venue_name)           AS venue_name,
                coalesce(e.venue_address, o.venue_address)     AS venue_address,
                coalesce(e.maps_url, o.maps_url)               AS maps_url,
                coalesce(e.directions_i18n, o.directions_i18n) AS directions_i18n,
                o.children_note_i18n
           FROM invitation i
           JOIN event e ON e.id = i.event_id
           LEFT JOIN occasion o ON o.id = e.occasion_id
          WHERE i.contact_id = ?
          ORDER BY e.starts_at, e.sort_order`,
      )
      .bind(contact.id),
    db
      .prepare(
        `SELECT s.id, s.invitation_id, s.kind, s.status, s.released_reason, s.attendee_name, s.is_lap_infant,
                s.dietary_flags, s.dietary_note, s.dietary_consent_at
           FROM seat s JOIN invitation i ON i.id = s.invitation_id
          WHERE i.contact_id = ?
          ORDER BY s.kind, s.id`,
      )
      .bind(contact.id),
    db
      .prepare(
        `SELECT u.id, u.kind, u.message_i18n, u.created_at, u.event_id, u.occasion_id
           FROM event_update u
          WHERE u.event_id IN (SELECT event_id FROM invitation WHERE contact_id = ?1)
             OR u.occasion_id IN (SELECT e.occasion_id FROM invitation i JOIN event e ON e.id = i.event_id
                                   WHERE i.contact_id = ?1)
          ORDER BY u.created_at DESC`,
      )
      .bind(contact.id),
  ]);

  const w = wedding.results[0] as WeddingRow | undefined;
  if (!w) return null;
  return {
    contact,
    wedding: w,
    invitations: invitations.results as InvitationView[],
    seats: seats.results as SeatRow[],
    updates: updates.results as UpdateRow[],
  };
}

// A Contact's write re-checks the Headcount Lock in SQL, so a reply racing the lock can't slip through.
// A host's write (on the Contact's behalf) only checks that the Invitation belongs to the Contact.
function guard(inv: string, contact: string, via: "link" | "host"): string {
  const lock =
    via === "link"
      ? "AND coalesce(i2.reply_by, e.headcount_lock_at) > unixepoch() AND (e.locked_at IS NULL OR i2.reply_by IS NOT NULL)"
      : "";
  return `EXISTS (SELECT 1 FROM invitation i2 JOIN event e ON e.id = i2.event_id
                   WHERE i2.id = ${inv} AND i2.contact_id = ${contact} ${lock})`;
}

/** Apply a Plan atomically (D1 runs a batch as one transaction). */
export async function savePlan(db: D1Database, contactId: string, plan: Plan, via: "link" | "host" = "link"): Promise<void> {
  const stmts: D1PreparedStatement[] = [];
  for (const s of plan.seats) {
    stmts.push(
      db
        .prepare(
          `UPDATE seat SET status = ?1, released_reason = ?2, attendee_name = ?3, is_lap_infant = ?4,
                           dietary_flags = ?5, dietary_note = ?6, dietary_consent_at = ?7, updated_at = unixepoch()
            WHERE id = ?8 AND invitation_id = ?9 AND ${guard("?9", "?10", via)}`,
        )
        .bind(
          s.status,
          s.releasedReason,
          s.name,
          s.infant ? 1 : 0,
          s.flags ? JSON.stringify(s.flags) : null,
          s.note,
          s.consentAt,
          s.seatId,
          s.invitationId,
          contactId,
        ),
    );
  }
  for (const i of plan.invitations) {
    stmts.push(
      db
        .prepare(
          `UPDATE invitation SET status = ?1, message_to_couple = ?2, responded_at = ?3, responded_via = ?6,
                                 needs_reconfirm = 0, updated_at = unixepoch()
            WHERE id = ?4 AND contact_id = ?5 AND ${guard("?4", "?5", via)}`,
        )
        .bind(i.status, i.message, i.respondedAt, i.invitationId, contactId, via),
    );
  }
  if (stmts.length) await db.batch(stmts);
}
