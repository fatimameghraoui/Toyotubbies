-- 0001 · PostGIS + geography columns for the expansion engine (docs/admin-expansion-engine.md §3).
-- Additive only: no existing column, row or constraint is changed. Safe to re-run (IF NOT EXISTS).
-- commune_centroids is deliberately skipped: clients carry their own lat/lng.

CREATE EXTENSION IF NOT EXISTS postgis;

-- Generated from lat/lng, so it can never drift from them and the app never writes it.
-- SRID set explicitly: ST_MakePoint alone has SRID 0. Order is (lng, lat) = (x, y).
ALTER TABLE partner_stores
  ADD COLUMN IF NOT EXISTS geog geography(Point, 4326)
  GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography) STORED;

ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS geog geography(Point, 4326)
  GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography) STORED;

-- GIST indexes so ST_DWithin(a.geog, b.geog, metres) is index-backed.
CREATE INDEX IF NOT EXISTS partner_stores_geog_idx ON partner_stores USING GIST (geog);
CREATE INDEX IF NOT EXISTS clients_geog_idx ON clients USING GIST (geog);
