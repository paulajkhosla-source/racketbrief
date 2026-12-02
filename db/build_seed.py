#!/usr/bin/env python3
"""Generate db/seed.sql (idempotent upserts) from data/catalogue/rackets.json and build a local SQLite dev DB at data/racketbrief.sqlite.
Usage: python3 db/build_seed.py   then on Neon later:  psql "$DATABASE_URL" -f db/migrations/001_init.sql -f db/seed.sql"""
import json, os, sqlite3, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cat = json.load(open(os.path.join(ROOT, "data/catalogue/rackets.json")))
srcs = [s for s in json.load(open(os.path.join(ROOT, "pipeline/sources.json"))) if s.get("terms_ok", True)]
now = datetime.date.today().isoformat()
def q(v):
    if v is None: return "NULL"
    if isinstance(v, bool): return "TRUE" if v else "FALSE"
    if isinstance(v, (int, float)): return str(v)
    return "'" + str(v).replace("'", "''") + "'"
rows = {"sources": [], "rackets": [], "racket_specs": [], "price_snapshots": []}
for s in srcs: rows["sources"].append((s["id"], s["name"], s["base"], s["kind"], s["currency"], s.get("ships_from")))
for r in cat["rackets"]:
    rows["rackets"].append((r["id"], r["brand"], r["model"], r["year"], r["audience"], r.get("imageUrl"), json.dumps(r["titleSeen"]), now))
    for f, sv in r["specs"].items():
        v = sv.get("value"); v = None if v is None else (str(v).lower() if isinstance(v, bool) else str(v))
        rows["racket_specs"].append((r["id"], f, v, sv.get("source"), sv.get("url"), sv.get("checked"), sv.get("confidence"), sv.get("raw"),
                                     json.dumps(sv["conflict"]) if sv.get("conflict") else None))
    for p in r["prices"]:
        rows["price_snapshots"].append((r["id"], p["retailerId"], p["priceGbp"], p["priceRaw"], p["currency"], p["inStock"], p["url"], p["checked"]))
COLS = {"sources": "id,name,base_url,kind,currency,ships_from", "rackets": "id,brand,model,year,audience,image_url,titles_seen,imported_at",
        "racket_specs": "racket_id,field,value,source_id,source_url,checked_on,confidence,raw,conflict",
        "price_snapshots": "racket_id,source_id,price_gbp,price_raw,currency,in_stock,url,checked_on"}
PK = {"sources": "id", "rackets": "id", "racket_specs": "racket_id,field", "price_snapshots": "racket_id,source_id,checked_on"}
with open(os.path.join(ROOT, "db/seed.sql"), "w") as f:
    f.write(f"-- generated {now} from data/catalogue/rackets.json ({len(cat['rackets'])} rackets)\nBEGIN;\n")
    for t, rs in rows.items():
        cols = COLS[t].split(","); upd = ",".join(f"{c}=EXCLUDED.{c}" for c in cols if c not in PK[t].split(","))
        for row in rs:
            f.write(f"INSERT INTO {t} ({COLS[t]}) VALUES ({','.join(q(v) for v in row)}) ON CONFLICT ({PK[t]}) DO UPDATE SET {upd};\n")
    f.write("COMMIT;\n")
dbp = os.path.join(ROOT, "data/racketbrief.sqlite")
if os.path.exists(dbp): os.remove(dbp)
con = sqlite3.connect(dbp)
con.executescript(open(os.path.join(ROOT, "db/migrations/001_init.sql")).read())
con.executescript(open(os.path.join(ROOT, "db/seed.sql")).read().replace("BEGIN;", "BEGIN TRANSACTION;"))
for t in rows: print(t, con.execute(f"SELECT count(*) FROM {t}").fetchone()[0])
