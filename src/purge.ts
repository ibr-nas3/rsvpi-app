// The 30-day purge (docs/v1-scope.md, "Retention"), run by the same Cron Trigger as the Headcount Lock.
//
// 30 days after a Wedding's last Event ends, every guest's data is deleted: Contacts, and through
// ON DELETE CASCADE their Invitations, Seats (Attendee names, dietary notes), Reserve List entries,
// Check-ins and message log. Share Links and Door Links go too. What stays: the Events, the hosts' own
// text, and anonymous counts per Event in event_stats. The Wedding is marked purged, which closes the admin.
// The caller deletes the Wedding's uploaded images from R2 (prefix w/<wedding id>/).

import type { Db } from "./sql.ts";

export const RETENTION_DAYS = 30;

/** When a Wedding's guest data is deleted: its last Event's end (or start) plus 30 days. Null without Events. */
export function purgeDate(events: Array<{ starts_at: number; ends_at?: number | null }>): number | null {
  if (!events.length) return null;
  return Math.max(...events.map((e) => e.ends_at ?? e.starts_at)) + RETENTION_DAYS * 86400;
}

const LAST_END = "(SELECT max(coalesce(e.ends_at, e.starts_at)) FROM event e WHERE e.wedding_id = wedding.id)";

/** Purge every Wedding that is due. Returns the purged Weddings' ids. Idempotent. */
export async function purgeDue(db: Db, now: number): Promise<string[]> {
  const { results } = await db
    .prepare(`SELECT id FROM wedding WHERE purged_at IS NULL AND ${LAST_END} + ?1 <= ?2`)
    .bind(RETENTION_DAYS * 86400, now)
    .all<{ id: string }>();
  for (const { id } of results) {
    await db.batch([
      db
        .prepare(
          `INSERT OR REPLACE INTO event_stats
             (event_id, invitations, seats_allocated, seats_confirmed, invitations_declined, admitted, admitted_by_exception,
              seats_offered, seats_released_at_lock, captured_at)
           SELECT e.id,
                  (SELECT count(*) FROM invitation i WHERE i.event_id = e.id),
                  (SELECT count(*) FROM seat s JOIN invitation i ON i.id = s.invitation_id WHERE i.event_id = e.id AND s.status <> 'released'),
                  (SELECT count(*) FROM seat s JOIN invitation i ON i.id = s.invitation_id WHERE i.event_id = e.id AND s.status = 'confirmed'),
                  (SELECT count(*) FROM invitation i WHERE i.event_id = e.id AND i.status = 'declined'),
                  (SELECT coalesce(sum(c.admitted), 0) FROM checkin c JOIN invitation i ON i.id = c.invitation_id WHERE i.event_id = e.id),
                  (SELECT coalesce(sum(c.admitted), 0) FROM checkin c JOIN invitation i ON i.id = c.invitation_id WHERE i.event_id = e.id AND c.is_exception = 1),
                  (SELECT count(*) FROM seat s JOIN invitation i ON i.id = s.invitation_id WHERE i.event_id = e.id),
                  (SELECT count(*) FROM seat s JOIN invitation i ON i.id = s.invitation_id
                    WHERE i.event_id = e.id AND s.status = 'released' AND s.released_reason = 'headcount_lock'),
                  ?2
             FROM event e WHERE e.wedding_id = ?1`,
        )
        .bind(id, now),
      db.prepare("DELETE FROM contact WHERE wedding_id = ?").bind(id),
      db.prepare("DELETE FROM share_link WHERE wedding_id = ?").bind(id),
      db.prepare("DELETE FROM door_link WHERE wedding_id = ?").bind(id),
      // The uploaded images are deleted from R2 by the caller; drop the references to them.
      db
        .prepare(
          `UPDATE wedding SET purged_at = ?2, purge_after = ${LAST_END} + ?3,
                  design = CASE WHEN design IS NULL THEN NULL ELSE json_remove(design, '$.image', '$.card') END
            WHERE id = ?1`,
        )
        .bind(id, now, RETENTION_DAYS * 86400),
    ]);
  }
  return results.map((r) => r.id);
}

/** The part of R2Bucket the purge uses. */
type Bucket = {
  list(o: { prefix: string; cursor?: string }): Promise<{ objects: Array<{ key: string }>; truncated: boolean; cursor?: string }>;
  delete(keys: string[]): Promise<void>;
};

/** Delete every uploaded image of a Wedding. */
export async function purgeMedia(bucket: Bucket | undefined, weddingId: string): Promise<number> {
  if (!bucket) return 0;
  let n = 0;
  let cursor: string | undefined;
  do {
    const page = await bucket.list({ prefix: `w/${weddingId}/`, cursor });
    if (page.objects.length) await bucket.delete(page.objects.map((o) => o.key));
    n += page.objects.length;
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return n;
}
