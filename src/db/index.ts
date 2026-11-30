import "server-only";
import type { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { createPglite } from "./client";
import * as schema from "./schema";

// Lokal ishlab chiqish: PGlite (Postgres, o'rnatishsiz, fayl .data/pglite da).
// Production'da Neon'ga o'tiladi (DATABASE_URL) — 5-bosqichda.
const globalForDb = globalThis as unknown as { pglite?: PGlite };
const client = globalForDb.pglite ?? createPglite();
if (process.env.NODE_ENV !== "production" && !globalForDb.pglite) {
  globalForDb.pglite = client;
  // Jarayon to'xtaganda bazani to'g'ri yopish — aks holda PGlite papkasi buzilishi mumkin
  // (unda: npm run db:reset).
  const close = () => void client.close().finally(() => process.exit(0));
  process.once("SIGINT", close);
  process.once("SIGTERM", close);
}

export const db = drizzle(client, { schema });
export { schema };
