-- Headcount chain (docs/v1-scope.md):
-- * invitation.reply_by: a reply deadline of its own, for Invitations sent from the Reserve List once the
--   Event's Headcount Lock has passed. NULL means the Event's Headcount Lock.
-- * reserve_entry.adults/children: the Seats the hosts would give if they invite this Contact.
-- * occasion.children_seating: where the Occasion's children sit, for the caterer. NULL: in their own
--   Invitation's hall; 'separate': a children's area of its own; otherwise the id of one of its Events.
-- * event.attended: how many actually came, entered by the hosts after the Event (until Check-in counts it).
ALTER TABLE invitation ADD COLUMN reply_by INTEGER;
ALTER TABLE reserve_entry ADD COLUMN adults INTEGER NOT NULL DEFAULT 1 CHECK (adults BETWEEN 0 AND 50);
ALTER TABLE reserve_entry ADD COLUMN children INTEGER NOT NULL DEFAULT 0 CHECK (children BETWEEN 0 AND 50);
ALTER TABLE occasion ADD COLUMN children_seating TEXT;
ALTER TABLE event ADD COLUMN attended INTEGER CHECK (attended IS NULL OR attended >= 0);

CREATE INDEX invitation_reply_by ON invitation (reply_by) WHERE reply_by IS NOT NULL;
