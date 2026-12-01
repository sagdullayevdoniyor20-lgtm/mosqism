/**
 * Deploy paytida (Vercel build: npm run vercel-build): pg_trgm, migratsiyalar, baza bo'sh bo'lsa — demo seed.
 * Takror ishga tushirish xavfsiz: migratsiyalar bir marta qo'llanadi, seed faqat bo'sh bazaga.
 */
import { existsSync } from "node:fs";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import * as s from "../src/db/schema";
import { seedDemo } from "../src/db/demo-data";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
// Migratsiya uchun pooler'siz ulanish (Neon: DATABASE_URL_UNPOOLED), bo'lmasa — oddiy
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("✗ DATABASE_URL yo'q — Vercel'da Neon bazasini loyihaga ulang");
  process.exit(1);
}

const pool = new Pool({ connectionString: url, max: 1 });
try {
  await pool.query("CREATE EXTENSION IF NOT EXISTS pg_trgm;");
  const db = drizzle(pool, { schema: s });
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("✓ Migratsiyalar qo'llandi");
  const { rows } = await pool.query<{ n: number }>("select count(*)::int as n from parts");
  if (rows[0].n === 0) {
    const n = await seedDemo(db);
    console.log(`✓ Demo seed: ${n.models} model, ${n.parts} qism, ${n.offers} taklif`);
  } else {
    console.log(`✓ Bazada ${rows[0].n} qism bor — seed o'tkazib yuborildi`);
  }
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await pool.end();
}
