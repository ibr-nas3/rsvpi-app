-- 0002: settings the admin needs that previously lived only in the import config.
--   invite_message_i18n: tap-to-send WhatsApp text per language; {name} and {link} are replaced.
--   default_country_code: for phone numbers typed without one, e.g. '+962'.
ALTER TABLE wedding ADD COLUMN invite_message_i18n TEXT CHECK (invite_message_i18n IS NULL OR json_valid(invite_message_i18n));
ALTER TABLE wedding ADD COLUMN default_country_code TEXT CHECK (default_country_code IS NULL OR default_country_code GLOB '+[1-9]*');
