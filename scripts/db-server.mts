/**
 * Lokal Postgres: PGlite + pg_trgm, alohida jarayonda, oddiy Postgres protokoli bilan.
 * Ilova va skriptlar unga DATABASE_URL orqali ulanadi (production'da — Neon).
 *
 *   npm run db:server     # alohida terminalda ochiq tursin
 *
 * To'xtatish: Ctrl+C (baza to'g'ri yopiladi).
 */
import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const dir = process.env.PGLITE_DIR ?? "./.data/pglite";
const port = Number(process.env.PGLITE_PORT ?? 5433);

mkdirSync(dir, { recursive: true });
const db = await PGlite.create(dir, { extensions: { pg_trgm } });
await db.exec("CREATE EXTENSION IF NOT EXISTS pg_trgm;");

const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 20 });
await server.start();
console.log(`✓ PGlite Postgres: postgres://postgres:postgres@127.0.0.1:${port}/postgres  (papka: ${dir})`);

let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  console.log("… baza yopilmoqda");
  await server.stop();
  await db.close();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
process.on("SIGBREAK", shutdown); // Windows: Ctrl+Break / konsol yopilishi
