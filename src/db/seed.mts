/**
 * Demo seed: npm run db:seed (yoki db:reset). Ma'lumotlar — src/db/demo-data.ts
 */
import { existsSync } from "node:fs";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as s from "./schema";
import { seedDemo } from "./demo-data";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const client = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });

try {
  const n = await seedDemo(drizzle(client, { schema: s }));
  console.log(`✓ Seed: ${n.models} model, ${n.parts} qism, ${n.offers} taklif, ${n.sellers} sotuvchi`);
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await client.end();
}
