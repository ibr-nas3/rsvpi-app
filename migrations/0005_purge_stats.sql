-- The 30-day purge keeps anonymous counts per Event in event_stats. These two let hosts (and we) still see
-- what the Headcount Lock released after the Seats themselves are gone.
ALTER TABLE event_stats ADD COLUMN seats_offered INTEGER NOT NULL DEFAULT 0;
ALTER TABLE event_stats ADD COLUMN seats_released_at_lock INTEGER NOT NULL DEFAULT 0;
