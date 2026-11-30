import "server-only";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "./schema";

// Lokal ishlab chiqish: PGlite (Postgres, o'rnatishsiz, fayl .data/pglite da).
// Production'da Neon'ga o'tiladi (DATABASE_URL) — 5-bosqichda.
const globalForDb = globalThis as unknown as { pglite?: PGlite };
const client = globalForDb.pglite ?? new PGlite(process.env.PGLITE_DIR ?? "./.data/pglite");
if (process.env.NODE_ENV !== "production") globalForDb.pglite = client;

export const db = drizzle(client, { schema });
export { schema };
