-- 0002 · Output table of scripts/score-grid.ts (docs/admin-expansion-engine.md §10, scored on a grid).
-- One row per (250 m cell, store category). Fully derived data: the script rewrites it on every run.

CREATE TABLE IF NOT EXISTS expansion_grid (
  cell_id      text NOT NULL,              -- "r<row>c<col>" from the SW corner of the grid
  category     text NOT NULL,
  lat          double precision NOT NULL,  -- cell centre
  lng          double precision NOT NULL,
  geog         geography(Point, 4326)
               GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography) STORED,
  d_k          double precision NOT NULL,  -- distance-decayed clients unserved in this category
  partners_1km integer NOT NULL,           -- partner stores (any category) within 1 km
  acq_cost_da  double precision NOT NULL,  -- 8000 / (1 + partners_1km)
  basket_da    double precision,           -- B_k: average accepted sale price in this category
  expected_da  double precision,           -- D_k * p * B_k * m - acq_cost, DA per month
  scored_at    timestamptz NOT NULL DEFAULT now()
);

-- One row per (cell, category). A unique index rather than a composite PRIMARY KEY: drizzle-kit 0.31
-- cannot introspect composite PKs over the Neon HTTP driver (sends the query without its parameters).
CREATE UNIQUE INDEX IF NOT EXISTS expansion_grid_cell_category ON expansion_grid (cell_id, category);
CREATE INDEX IF NOT EXISTS expansion_grid_geog_idx ON expansion_grid USING GIST (geog);
CREATE INDEX IF NOT EXISTS expansion_grid_expected_idx ON expansion_grid (category, expected_da DESC NULLS LAST);
