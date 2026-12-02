// Loads the migration + seed into an in-memory Postgres (PGlite) to prove the SQL is Neon/Postgres-ready. No network, no Neon.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "fs";
const db = new PGlite();
await db.exec(readFileSync("db/migrations/001_init.sql", "utf8"));
await db.exec(readFileSync("db/seed.sql", "utf8"));
await db.exec(readFileSync("db/seed.sql", "utf8")); // idempotent re-run
for (const t of ["sources", "rackets", "racket_specs", "price_snapshots"]) console.log(t, (await db.query(`select count(*)::int n from ${t}`)).rows[0].n);
console.log((await db.query(`select field, round(100.0*count(value)/count(*),1) pct_known from racket_specs group by field order by 2 desc`)).rows);
