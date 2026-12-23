-- A Wedding's Design (GLOSSARY.md: Theme + Wording), as JSON parsed by src/design.ts.
-- NULL means the default Theme with no extra Wording.
ALTER TABLE wedding ADD COLUMN design TEXT CHECK (design IS NULL OR json_valid(design));
