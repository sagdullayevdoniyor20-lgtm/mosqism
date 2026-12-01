/** Test bazasi: xotiradagi PGlite + pg_trgm, haqiqiy migratsiyalar va demo seed. */
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../src/db/schema";
import { seedDemo } from "../src/db/demo-data";

const client = await PGlite.create({ extensions: { pg_trgm } });
await client.exec("CREATE EXTENSION IF NOT EXISTS pg_trgm;");
export const db = drizzle({ client, schema });
await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
export const seeded = await seedDemo(db);
export { schema };

// Testlarda demo do'konlar oddiy do'kon sifatida (namuna cheklovi alohida testda)
await client.exec(`UPDATE sellers SET demo = false;`);
