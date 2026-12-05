-- Sign-up creates accounts without a location (we never guess where a client lives).
-- geog is generated from lat/lng, so it is simply NULL for those rows; GIST indexes skip NULLs.
-- Existing rows are untouched. Reverse: SET NOT NULL (only once every row has coordinates).
ALTER TABLE clients ALTER COLUMN lat DROP NOT NULL;
ALTER TABLE clients ALTER COLUMN lng DROP NOT NULL;
