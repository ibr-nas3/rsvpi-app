// The Headcount Lock (GLOSSARY.md), run by a Cron Trigger. Idempotent: running it again changes nothing.
//
// Unanswered Seats are Released once their Invitation's deadline passes: the Event's Headcount Lock, or
// the Invitation's own reply_by when it was sent from the Reserve List after the lock. Then the Event is
// marked locked, which closes replies by link and starts flagging later changes for the caterer.
// Nothing else happens automatically: the admin's Overview prompts the hosts to use the Reserve List.

import type { Db } from "./sql.ts";

export async function runHeadcountLocks(db: Db, now: number): Promise<{ released: number; locked: number }> {
  const [released, locked] = await db.batch([
    db
      .prepare(
        `UPDATE seat SET status = 'released', released_reason = 'headcount_lock', updated_at = ?1,
                         attendee_name = NULL, dietary_flags = NULL, dietary_note = NULL, dietary_consent_at = NULL
          WHERE status = 'unanswered'
            AND invitation_id IN (SELECT i.id FROM invitation i JOIN event e ON e.id = i.event_id
                                   WHERE coalesce(i.reply_by, e.headcount_lock_at) <= ?1)`,
      )
      .bind(now),
    db.prepare("UPDATE event SET locked_at = ?1 WHERE locked_at IS NULL AND headcount_lock_at <= ?1").bind(now),
  ]);
  return { released: released.meta.changes, locked: locked.meta.changes };
}
