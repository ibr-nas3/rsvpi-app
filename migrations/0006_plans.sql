-- Plans (docs/pricing.md): one payment per Wedding, capped by Contacts (households). Prices live in src/plans.ts.
ALTER TABLE wedding ADD COLUMN plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'wedding', 'large'));
ALTER TABLE wedding ADD COLUMN currency TEXT NOT NULL DEFAULT 'GBP' CHECK (currency IN ('GBP', 'EUR', 'USD'));

-- Weddings that predate plans (our own) get the largest, so nothing they already do starts failing.
UPDATE wedding SET plan = 'large';

-- The cap, enforced for every way a Contact is added (admin, import). It never touches replies: guests only change
-- Seats. An upsert of a Contact who already exists (same phone) is not a new household, so it is let through.
-- Keep the numbers in step with PLANS in src/plans.ts (test/plans.test.ts checks).
CREATE TRIGGER contact_household_cap BEFORE INSERT ON contact
WHEN NOT EXISTS (SELECT 1 FROM contact WHERE wedding_id = NEW.wedding_id AND phone_e164 = NEW.phone_e164)
 AND (SELECT count(*) FROM contact WHERE wedding_id = NEW.wedding_id) >=
     (SELECT CASE plan WHEN 'free' THEN 50 WHEN 'wedding' THEN 300 ELSE 1000 END FROM wedding WHERE id = NEW.wedding_id)
BEGIN
  SELECT RAISE(ABORT, 'household cap reached');
END;
