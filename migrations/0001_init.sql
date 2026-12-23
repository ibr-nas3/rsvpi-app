-- 0001_init: core schema for Weddings, Events, Invitations, Seats and Check-in.
-- Terms follow GLOSSARY.md. Rationale lives in docs/data-model.md.
--
-- Conventions
--   * ids are app-generated TEXT (UUIDv7), so rows can be created before insert.
--   * times are INTEGER unix seconds, UTC. Display uses wedding.timezone.
--   * *_i18n columns hold host-written text as JSON:
--       {"<lang>": {"text": "...", "status": "draft"|"published", "source": "host"|"suggested"}}
--     Guests only ever see entries with status "published".
--   * booleans are INTEGER 0/1.
--   * every table that holds guests' personal data hangs off contact with ON DELETE CASCADE,
--     so the 30-day purge is one DELETE FROM contact WHERE wedding_id = ?.

-- ---------------------------------------------------------------------------
-- Wedding and hosts
-- ---------------------------------------------------------------------------

CREATE TABLE wedding (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,                          -- host-facing label only
  timezone        TEXT NOT NULL,                          -- IANA, e.g. 'Asia/Amman'
  default_lang    TEXT NOT NULL DEFAULT 'en',
  languages       TEXT NOT NULL DEFAULT '["en"]' CHECK (json_valid(languages)),
  greeting_i18n   TEXT CHECK (greeting_i18n IS NULL OR json_valid(greeting_i18n)),
  gift_enabled    INTEGER NOT NULL DEFAULT 0 CHECK (gift_enabled IN (0, 1)),
  gift_text_i18n  TEXT CHECK (gift_text_i18n IS NULL OR json_valid(gift_text_i18n)),
  gift_url        TEXT,
  purge_after     INTEGER,                                -- last Event end + 30 days, kept in sync by the app
  purged_at       INTEGER,
  created_at      INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (gift_enabled = 0 OR gift_url IS NOT NULL)
) STRICT;

-- Emails allowed into /admin. The Worker matches the email in Cloudflare Access's signed token against this table.
CREATE TABLE wedding_admin (
  wedding_id  TEXT NOT NULL REFERENCES wedding (id) ON DELETE CASCADE,
  email       TEXT NOT NULL CHECK (email = lower(email)),
  created_at  INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (wedding_id, email)
) STRICT;

CREATE TABLE host_group (
  id          TEXT PRIMARY KEY,
  wedding_id  TEXT NOT NULL REFERENCES wedding (id) ON DELETE CASCADE,
  name        TEXT NOT NULL,                              -- e.g. "Bride's side"
  UNIQUE (wedding_id, name),
  UNIQUE (id, wedding_id)
) STRICT;

-- ---------------------------------------------------------------------------
-- Occasions and Events (ADR 0001: segregated halls are separate Events)
-- ---------------------------------------------------------------------------

CREATE TABLE occasion (
  id                  TEXT PRIMARY KEY,
  wedding_id          TEXT NOT NULL REFERENCES wedding (id) ON DELETE CASCADE,
  name_i18n           TEXT NOT NULL CHECK (json_valid(name_i18n)),
  children_note_i18n  TEXT CHECK (children_note_i18n IS NULL OR json_valid(children_note_i18n)),
  venue_name          TEXT,
  venue_address       TEXT,
  maps_url            TEXT,
  directions_i18n     TEXT CHECK (directions_i18n IS NULL OR json_valid(directions_i18n)),
  UNIQUE (id, wedding_id)
) STRICT;

-- Venue fields on an Event override its Occasion's; an Event with no Occasion must carry its own.
CREATE TABLE event (
  id                 TEXT PRIMARY KEY,
  wedding_id         TEXT NOT NULL REFERENCES wedding (id) ON DELETE CASCADE,
  occasion_id        TEXT,
  name_i18n          TEXT NOT NULL CHECK (json_valid(name_i18n)),
  details_i18n       TEXT CHECK (details_i18n IS NULL OR json_valid(details_i18n)),
  starts_at          INTEGER NOT NULL,
  ends_at            INTEGER,
  venue_name         TEXT,
  venue_address      TEXT,
  maps_url           TEXT,
  directions_i18n    TEXT CHECK (directions_i18n IS NULL OR json_valid(directions_i18n)),
  capacity           INTEGER CHECK (capacity IS NULL OR capacity > 0),
  headcount_lock_at  INTEGER NOT NULL,
  locked_at          INTEGER,                             -- set by the cron job once unanswered Seats are Released
  sort_order         INTEGER NOT NULL DEFAULT 0,
  UNIQUE (id, wedding_id),
  FOREIGN KEY (occasion_id, wedding_id) REFERENCES occasion (id, wedding_id) ON DELETE RESTRICT,
  CHECK (ends_at IS NULL OR ends_at > starts_at),
  CHECK (headcount_lock_at <= starts_at)
) STRICT;

CREATE INDEX event_by_wedding ON event (wedding_id, starts_at);
CREATE INDEX event_pending_lock ON event (headcount_lock_at) WHERE locked_at IS NULL;

-- Host-posted changes. 'reconfirm' also sets needs_reconfirm on the affected Invitations.
CREATE TABLE event_update (
  id            TEXT PRIMARY KEY,
  wedding_id    TEXT NOT NULL REFERENCES wedding (id) ON DELETE CASCADE,
  event_id      TEXT,
  occasion_id   TEXT,
  kind          TEXT NOT NULL CHECK (kind IN ('notify', 'reconfirm')),
  message_i18n  TEXT NOT NULL CHECK (json_valid(message_i18n)),
  created_at    INTEGER NOT NULL DEFAULT (unixepoch()),
  FOREIGN KEY (event_id, wedding_id)    REFERENCES event (id, wedding_id)    ON DELETE CASCADE,
  FOREIGN KEY (occasion_id, wedding_id) REFERENCES occasion (id, wedding_id) ON DELETE CASCADE,
  CHECK ((event_id IS NULL) <> (occasion_id IS NULL))
) STRICT;

-- ---------------------------------------------------------------------------
-- Contacts, Invitations, Seats (personal data: purged 30 days after the last Event)
-- ---------------------------------------------------------------------------

CREATE TABLE contact (
  id                   TEXT PRIMARY KEY,
  wedding_id           TEXT NOT NULL REFERENCES wedding (id) ON DELETE CASCADE,
  display_name         TEXT NOT NULL,
  phone_e164           TEXT CHECK (phone_e164 IS NULL OR phone_e164 GLOB '+[1-9][0-9]*'),
  phone_last4          TEXT GENERATED ALWAYS AS (substr(phone_e164, -4)) VIRTUAL,
  preferred_lang       TEXT NOT NULL DEFAULT 'en',
  host_notes           TEXT,
  personal_token       TEXT NOT NULL UNIQUE,              -- stored in plaintext so tap-to-send can re-show the link
  whatsapp_opt_in_at   INTEGER,
  whatsapp_opt_out_at  INTEGER,
  created_at           INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at           INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (id, wedding_id)
) STRICT;

CREATE UNIQUE INDEX contact_phone ON contact (wedding_id, phone_e164) WHERE phone_e164 IS NOT NULL;
CREATE INDEX contact_last4 ON contact (wedding_id, phone_last4);
CREATE INDEX contact_name ON contact (wedding_id, display_name COLLATE NOCASE);

CREATE TABLE invitation (
  id                 TEXT PRIMARY KEY,
  wedding_id         TEXT NOT NULL,
  contact_id         TEXT NOT NULL,
  event_id           TEXT NOT NULL,
  -- Single-column FK: a composite one with SET NULL would also null wedding_id. Same-Wedding is checked by the app.
  host_group_id      TEXT REFERENCES host_group (id) ON DELETE SET NULL,
  checkin_code       TEXT NOT NULL UNIQUE,                -- opaque token in the QR; deliberately not the personal_token
  status             TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'responded', 'declined')),
  needs_reconfirm    INTEGER NOT NULL DEFAULT 0 CHECK (needs_reconfirm IN (0, 1)),
  message_to_couple  TEXT,
  responded_at       INTEGER,
  responded_via      TEXT CHECK (responded_via IN ('link', 'bot', 'host')),
  created_at         INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at         INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (contact_id, event_id),
  FOREIGN KEY (contact_id, wedding_id)    REFERENCES contact (id, wedding_id)    ON DELETE CASCADE,
  FOREIGN KEY (event_id, wedding_id)      REFERENCES event (id, wedding_id)      ON DELETE CASCADE,
  CHECK ((status = 'pending') = (responded_at IS NULL))
) STRICT;

CREATE INDEX invitation_by_event ON invitation (event_id, status);
CREATE INDEX invitation_by_contact ON invitation (contact_id);
CREATE INDEX invitation_by_host_group ON invitation (host_group_id);

-- One row per Seat. A Seat with attendee_name set is an Attendee.
CREATE TABLE seat (
  id                  TEXT PRIMARY KEY,
  invitation_id       TEXT NOT NULL REFERENCES invitation (id) ON DELETE CASCADE,
  kind                TEXT NOT NULL CHECK (kind IN ('adult', 'child')),
  status              TEXT NOT NULL DEFAULT 'unanswered' CHECK (status IN ('unanswered', 'confirmed', 'released')),
  released_reason     TEXT CHECK (released_reason IN ('contact', 'host', 'declined', 'headcount_lock')),
  attendee_name       TEXT,
  is_lap_infant       INTEGER NOT NULL DEFAULT 0 CHECK (is_lap_infant IN (0, 1)),
  dietary_flags       TEXT CHECK (dietary_flags IS NULL OR (json_valid(dietary_flags) AND json_type(dietary_flags) = 'array')),
  dietary_note        TEXT,
  dietary_consent_at  INTEGER,
  updated_at          INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK ((status = 'released') = (released_reason IS NOT NULL)),
  CHECK (is_lap_infant = 0 OR kind = 'child'),
  -- dietary notes need a named Attendee and recorded consent
  CHECK ((dietary_flags IS NULL AND dietary_note IS NULL)
         OR (attendee_name IS NOT NULL AND dietary_consent_at IS NOT NULL)),
  -- a Released Seat carries no personal data
  CHECK (status <> 'released' OR (attendee_name IS NULL AND dietary_flags IS NULL AND dietary_note IS NULL))
) STRICT;

CREATE INDEX seat_by_invitation ON seat (invitation_id, status);

CREATE TABLE reserve_entry (
  id          TEXT PRIMARY KEY,
  wedding_id  TEXT NOT NULL,
  contact_id  TEXT NOT NULL,
  event_id    TEXT NOT NULL,
  priority    INTEGER NOT NULL DEFAULT 0,                 -- lower = invite first
  note        TEXT,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (contact_id, event_id),
  FOREIGN KEY (contact_id, wedding_id) REFERENCES contact (id, wedding_id) ON DELETE CASCADE,
  FOREIGN KEY (event_id, wedding_id)   REFERENCES event (id, wedding_id)   ON DELETE CASCADE
) STRICT;

CREATE INDEX reserve_by_event ON reserve_entry (event_id, priority);

-- ---------------------------------------------------------------------------
-- Share Links and Door Links (tokens shown once at creation; only a hash is stored)
-- ---------------------------------------------------------------------------

CREATE TABLE share_link (
  id             TEXT PRIMARY KEY,
  wedding_id     TEXT NOT NULL,
  host_group_id  TEXT NOT NULL,
  label          TEXT,
  token_hash     TEXT NOT NULL UNIQUE,                    -- hex SHA-256 of the token
  created_at     INTEGER NOT NULL DEFAULT (unixepoch()),
  revoked_at     INTEGER,
  FOREIGN KEY (host_group_id, wedding_id) REFERENCES host_group (id, wedding_id) ON DELETE CASCADE
) STRICT;

-- Valid only on the Event's local day (event.starts_at in wedding.timezone), enforced by the app.
CREATE TABLE door_link (
  id          TEXT PRIMARY KEY,
  wedding_id  TEXT NOT NULL,
  event_id    TEXT NOT NULL,
  label       TEXT,                                       -- e.g. "Women's hall, main door"
  token_hash  TEXT NOT NULL UNIQUE,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch()),
  revoked_at  INTEGER,
  FOREIGN KEY (event_id, wedding_id) REFERENCES event (id, wedding_id) ON DELETE CASCADE
) STRICT;

-- ---------------------------------------------------------------------------
-- Check-in
-- ---------------------------------------------------------------------------

-- Remaining headcount = Confirmed Seats - SUM(admitted). Records how many, never who.
CREATE TABLE checkin (
  id              TEXT PRIMARY KEY,
  invitation_id   TEXT NOT NULL REFERENCES invitation (id) ON DELETE CASCADE,
  door_link_id    TEXT REFERENCES door_link (id) ON DELETE SET NULL,
  admitted        INTEGER NOT NULL CHECK (admitted > 0),
  is_exception    INTEGER NOT NULL DEFAULT 0 CHECK (is_exception IN (0, 1)),
  exception_note  TEXT,
  created_at      INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (is_exception = 1 OR exception_note IS NULL)
) STRICT;

CREATE INDEX checkin_by_invitation ON checkin (invitation_id);

-- ---------------------------------------------------------------------------
-- WhatsApp
-- ---------------------------------------------------------------------------

-- Every message prepared (tap-to-send) or sent/received (bot). reminder_key makes scheduled sends idempotent.
CREATE TABLE message_log (
  id                   TEXT PRIMARY KEY,
  contact_id           TEXT NOT NULL REFERENCES contact (id) ON DELETE CASCADE,
  invitation_id        TEXT REFERENCES invitation (id) ON DELETE CASCADE,
  channel              TEXT NOT NULL CHECK (channel IN ('tap_to_send', 'bot')),
  direction            TEXT NOT NULL DEFAULT 'out' CHECK (direction IN ('out', 'in')),
  kind                 TEXT NOT NULL CHECK (kind IN ('invitation', 'reminder', 'update', 'qr', 'rsvp_reply')),
  reminder_key         TEXT,                              -- e.g. 'lock-7d', 'lock-2d', 'day-before'
  lang                 TEXT,
  provider_message_id  TEXT,
  status               TEXT NOT NULL CHECK (status IN ('prepared', 'sent', 'delivered', 'read', 'failed', 'received')),
  created_at           INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (channel = 'bot' OR direction = 'out')
) STRICT;

CREATE INDEX message_by_contact ON message_log (contact_id, created_at);
CREATE UNIQUE INDEX message_reminder_once ON message_log (contact_id, invitation_id, reminder_key)
  WHERE reminder_key IS NOT NULL AND status <> 'failed';

-- Meta-approved templates, shared by all Weddings on the one WhatsApp Business account.
CREATE TABLE whatsapp_template (
  name         TEXT NOT NULL,
  lang         TEXT NOT NULL,
  category     TEXT NOT NULL CHECK (category IN ('marketing', 'utility')),
  body         TEXT NOT NULL,
  meta_status  TEXT NOT NULL DEFAULT 'pending' CHECK (meta_status IN ('pending', 'approved', 'rejected')),
  updated_at   INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (name, lang)
) STRICT;

-- ---------------------------------------------------------------------------
-- Anonymous counts that survive the purge
-- ---------------------------------------------------------------------------

CREATE TABLE event_stats (
  event_id               TEXT PRIMARY KEY REFERENCES event (id) ON DELETE CASCADE,
  invitations            INTEGER NOT NULL,
  seats_allocated        INTEGER NOT NULL,
  seats_confirmed        INTEGER NOT NULL,
  invitations_declined   INTEGER NOT NULL,
  admitted               INTEGER NOT NULL,
  admitted_by_exception  INTEGER NOT NULL,
  captured_at            INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;
