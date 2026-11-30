import path from "node:path";
import { pathToFileURL } from "node:url";
import { PGlite, type Extension } from "@electric-sql/pglite";

// pg_trgm — imlo xatolariga chidamli qidiruv uchun.
// Paketning o'z `contrib/pg_trgm` eksporti fayl yo'lini import.meta.url orqali topadi,
// Next (Turbopack) esa uni o'zgartirib yuboradi — shuning uchun yo'lni aniq beramiz.
const pg_trgm: Extension = {
  name: "pg_trgm",
  setup: async () => ({
    bundlePath: pathToFileURL(path.join(process.cwd(), "node_modules/@electric-sql/pglite/dist/pg_trgm.tar.gz")),
  }),
};

/** PGlite (lokal Postgres) + pg_trgm. */
export function createPglite(dir = process.env.PGLITE_DIR ?? "./.data/pglite") {
  const pg = new PGlite(dir, { extensions: { pg_trgm } });
  // PGlite so'rovlarni navbatda bajaradi — bu birinchi bo'lib ishlaydi
  pg.exec("CREATE EXTENSION IF NOT EXISTS pg_trgm;").catch((e) => console.error("pg_trgm:", e));
  return pg;
}
