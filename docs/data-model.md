# Data model (D1)

The schema is [`migrations/0001_init.sql`](../migrations/0001_init.sql), plus [`0002`](../migrations/0002_wedding_invite_settings.sql), which adds `wedding.invite_message_i18n` (tap-to-send text, with `{name}` and `{link}`) and `wedding.default_country_code`. [`0006`](../migrations/0006_plans.sql) adds `wedding.plan` and `wedding.currency` and the `contact_household_cap` trigger, which refuses a new Contact past the Plan's cap ([pricing.md](pricing.md)). Terms are defined in [GLOSSARY.md](../GLOSSARY.md).

```mermaid
erDiagram
  wedding ||--o{ wedding_admin : "admitted by Access email"
  wedding ||--o{ host_group : ""
  wedding ||--o{ occasion : ""
  wedding ||--o{ event : ""
  wedding ||--o{ contact : ""
  occasion |o--o{ event : "groups halls"
  contact ||--o{ invitation : "one per Event"
  event ||--o{ invitation : ""
  host_group |o--o{ invitation : ""
  invitation ||--|{ seat : "one row per Seat"
  invitation ||--o{ checkin : "how many, not who"
  door_link |o--o{ checkin : ""
  event ||--o{ door_link : ""
  host_group ||--o{ share_link : ""
  contact ||--o{ reserve_entry : ""
  event ||--o{ reserve_entry : ""
  contact ||--o{ message_log : ""
  event ||--o| event_stats : "survives purge"
```

## Design choices

**Seats are rows, not counts.** Each Invitation has one `seat` row per allocated Seat, with a kind (adult or child) and a status (unanswered, confirmed or released). A Seat with `attendee_name` set *is* the Attendee. Count columns would need parallel name and dietary lists that drift out of step. With rows, Release at the Headcount Lock is a single `UPDATE`, capacity is a `COUNT`, and the rule "a dietary note needs a name and consent" is a CHECK constraint. Seats are interchangeable within a kind: confirming 3 of 4 adult Seats marks any 3. Changing an allocation means inserting or deleting rows.

**Integrity is enforced in the database.** These rules live in the schema, so a bug in the Worker can't break them:
- an Invitation's Contact and Event belong to the same Wedding (composite foreign keys)
- a dietary note needs a named Attendee and recorded consent
- a Released Seat carries no name or dietary data
- a Headcount Lock comes before the Event starts
- an Event Update targets exactly one Event *or* one Occasion
- a phone number is unique within a Wedding

D1 enforces foreign keys by default. Local `sqlite3` needs `PRAGMA foreign_keys = ON`.

**Three different tokens, deliberately separate:**

| Token | On | Stored as | Why |
|---|---|---|---|
| Personal Link | `contact.personal_token` | plaintext, unique | The admin must re-show the link for every tap-to-send reminder. Rotate it to revoke. |
| Check-in Code (the QR) | `invitation.checkin_code` | plaintext, unique | Scanned at the door. It is **not** the Personal Link token, so a screenshot of a QR can't open or edit the RSVP. |
| Share Link / Door Link | `token_hash` | SHA-256 | Shown once when created, never needed again, so a database leak doesn't hand out working links. |

**The purge is one statement.** Every table holding guests' data (`invitation`, `seat`, `checkin`, `reserve_entry`, `message_log`) hangs off `contact` with `ON DELETE CASCADE`. The purge job (`src/purge.ts`, on the 15-minute Cron Trigger) writes `event_stats` first, including Seats offered and Seats Released at the Headcount Lock, then runs `DELETE FROM contact WHERE wedding_id = ?`, then deletes the Wedding's `share_link` and `door_link` rows, sets `purged_at` (which closes the admin) and deletes the Wedding's uploaded images from R2. Events, Occasions, host text and anonymous counts remain.

**Host-written text is JSON per language.** Columns like `name_i18n` hold `{"en": {"text", "status", "source"}, "ar": {...}}`. Draft vs published and host vs suggested translation sit next to the text. Guests only see `published`. A separate translations table would mean polymorphic keys and joins for about 30 short strings per Wedding.

**Venue is inherited.** An Event's venue fields override its Occasion's. An unsegregated Event (no Occasion) carries its own. So a venue change made on the walimah Occasion reaches both halls.

## Key queries

Check-in, atomic. It admits `n` only if the remaining headcount allows it. D1 runs writes one at a time, so two scanners can't over-admit on the same Invitation. `changes() = 0` means "not enough remaining", and the scanner offers a Door Exception.

```sql
INSERT INTO checkin (id, invitation_id, door_link_id, admitted)
SELECT ?1, ?2, ?3, ?4
WHERE ?4 <= (SELECT count(*) FROM seat WHERE invitation_id = ?2 AND status = 'confirmed')
          - (SELECT coalesce(sum(admitted), 0) FROM checkin WHERE invitation_id = ?2 AND is_exception = 0);
```

Headcount Lock (cron), idempotent through `locked_at`:

```sql
UPDATE seat SET status = 'released', released_reason = 'headcount_lock', updated_at = unixepoch()
 WHERE status = 'unanswered'
   AND invitation_id IN (SELECT i.id FROM invitation i JOIN event e ON e.id = i.event_id
                          WHERE e.headcount_lock_at <= unixepoch() AND e.locked_at IS NULL);
UPDATE event SET locked_at = unixepoch() WHERE headcount_lock_at <= unixepoch() AND locked_at IS NULL;
```

The caterer's "late change" flag is derived, not stored: `seat.updated_at > event.locked_at`.

Reminders are made idempotent by a partial unique index on `message_log (contact_id, invitation_id, reminder_key)`. If a cron run is retried, the second insert fails instead of messaging someone twice. A `failed` send doesn't block a retry.

## Left to the app (not expressible in SQL)

- A Door Link only works on its Event's local day (`event.starts_at` in `wedding.timezone`).
- A Host Group on an Invitation belongs to the same Wedding. This is a single-column foreign key, because a composite one with `ON DELETE SET NULL` would also try to null `wedding_id`.
- Asking for re-confirmation sets `invitation.needs_reconfirm` on the affected Invitations when the `event_update` row is written.
- The purge date: the last Event's end (or start) plus 30 days, computed when needed (`src/purge.ts`); `wedding.purge_after` records it when the purge runs.
- Setting `updated_at` on writes. The only trigger is the Plan's household cap, which must hold for every way a Contact is added.

## Verified

On 2026-12-23 the migration was loaded into SQLite 3.54 and the following were exercised:
- the Haddad scenario: one Contact, men's and women's Invitations
- Release at the Headcount Lock and the Occasion-wide catering total
- partial Check-in, including an over-admission attempt correctly refused and a logged Door Exception
- the purge, which keeps Events and `event_stats`
- 13 invalid inserts, all rejected by constraints

## Uploaded images (R2)

A Design's image lives in the R2 bucket `rsvpi-media` (binding `MEDIA`) under `w/<wedding id>/<32 random chars>.<jpg|png|webp>`, and `wedding.design` holds its key. Keys are random, so they can't be guessed, and `/media/<key>` serves them on both Workers with `cache-control: private`. Uploads are JPEG, PNG or WebP up to 2 MB, typed from their bytes, never SVG. Replacing or removing an image deletes the old object. **Purging a Wedding must also delete everything under its `w/<wedding id>/` prefix.**
