/** Lokal bazani tozalash: sxemalarni o'chiradi (db:server ishlab turishi kerak). Keyin: migrate + seed. */
import { existsSync } from "node:fs";
import { Pool } from "pg";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.DATABASE_URL ?? "";
if (!/127\.0\.0\.1|localhost/.test(url)) {
  console.error("✗ db:reset faqat lokal baza uchun (DATABASE_URL localhost bo'lishi kerak).");
  process.exit(1);
}
const pool = new Pool({ connectionString: url, max: 1 });
await pool.query("DROP SCHEMA IF EXISTS drizzle CASCADE; DROP SCHEMA public CASCADE; CREATE SCHEMA public; CREATE EXTENSION IF NOT EXISTS pg_trgm;");
await pool.end();
console.log("✓ Lokal baza tozalandi");
