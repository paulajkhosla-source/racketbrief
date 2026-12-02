-- RacketBrief schema v1 (Postgres 15+/Neon; also loads in SQLite via db/build_dev.py which strips PG-only bits)
CREATE TABLE IF NOT EXISTS sources (
  id            TEXT PRIMARY KEY,           -- e.g. 'pdhsports'
  name          TEXT NOT NULL,
  base_url      TEXT NOT NULL,
  kind          TEXT NOT NULL CHECK (kind IN ('brand','retailer')),
  currency      TEXT NOT NULL,
  ships_from    TEXT
);

CREATE TABLE IF NOT EXISTS rackets (
  id            TEXT PRIMARY KEY,           -- slug, stable across imports
  brand         TEXT NOT NULL,
  model         TEXT NOT NULL,
  year          INTEGER,                    -- NULL = not stated by any source
  audience      TEXT NOT NULL CHECK (audience IN ('unisex','women','junior')),
  image_url     TEXT,                       -- source image; not displayed unless licensed
  titles_seen   TEXT NOT NULL,              -- JSON array of raw listing titles
  imported_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS rackets_brand_year ON rackets (brand, year);

-- One row per spec field per racket: every value carries where/when it came from.
CREATE TABLE IF NOT EXISTS racket_specs (
  racket_id     TEXT NOT NULL REFERENCES rackets(id) ON DELETE CASCADE,
  field         TEXT NOT NULL,              -- shape|balance|weightMin|weightMax|face|carbonK|core|surface|level|thicknessMm|statedFeel|adjustableWeight
  value         TEXT,                       -- NULL = unknown (never guessed)
  source_id     TEXT REFERENCES sources(id),
  source_url    TEXT,
  checked_on    TEXT,                       -- ISO date the page was fetched
  confidence    TEXT CHECK (confidence IN ('published','retailer','inferred')),
  raw           TEXT,                       -- the matched source text
  conflict      TEXT,                       -- JSON array of disagreeing {value, source, url} or NULL
  PRIMARY KEY (racket_id, field)
);

CREATE TABLE IF NOT EXISTS price_snapshots (
  racket_id     TEXT NOT NULL REFERENCES rackets(id) ON DELETE CASCADE,
  source_id     TEXT NOT NULL REFERENCES sources(id),
  price_gbp     NUMERIC(8,2),               -- NULL when the source lists non-GBP
  price_raw     NUMERIC(8,2) NOT NULL,
  currency      TEXT NOT NULL,
  in_stock      BOOLEAN NOT NULL,
  url           TEXT NOT NULL,              -- plain product URL, no affiliate tag
  checked_on    TEXT NOT NULL,
  PRIMARY KEY (racket_id, source_id, checked_on)
);
