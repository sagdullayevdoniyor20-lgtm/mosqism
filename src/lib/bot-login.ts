import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gte, isNull, lt } from "drizzle-orm";
import { db, schema as s } from "@/db";

/** Bot orqali kirish tokeni: 5 daqiqa amal qiladi, bir marta ishlatiladi. */
export const BOT_LOGIN_TTL_MS = 5 * 60_000;
export const BOT_LOGIN_PREFIX = "login_";
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
const fresh = () => gte(s.loginTokens.createdAt, new Date(Date.now() - BOT_LOGIN_TTL_MS));

export async function createLoginToken() {
  const token = randomBytes(24).toString("base64url"); // 32 belgi: start payload ≤ 64
  // Eskilarini tozalash (arzon, indeks — PK)
  await db.delete(s.loginTokens).where(lt(s.loginTokens.createdAt, new Date(Date.now() - 864e5)));
  await db.insert(s.loginTokens).values({ tokenHash: hashToken(token) });
  return token;
}

/** Bot: foydalanuvchi "Kirish"ni bosdi — tokenga user bog'lanadi. */
export async function confirmLoginToken(token: string, userId: number) {
  const rows = await db
    .update(s.loginTokens)
    .set({ userId })
    .where(and(eq(s.loginTokens.tokenHash, hashToken(token)), isNull(s.loginTokens.userId), isNull(s.loginTokens.usedAt), fresh()))
    .returning({ h: s.loginTokens.tokenHash });
  return rows.length > 0;
}

/** Sayt: token tasdiqlangan bo'lsa — userId (va token ishlatilgan deb belgilanadi). */
export async function consumeLoginToken(token: string): Promise<number | "pending" | "expired"> {
  const [row] = await db
    .select({ userId: s.loginTokens.userId, usedAt: s.loginTokens.usedAt, createdAt: s.loginTokens.createdAt })
    .from(s.loginTokens)
    .where(eq(s.loginTokens.tokenHash, hashToken(token)));
  if (!row || row.usedAt || row.createdAt.getTime() < Date.now() - BOT_LOGIN_TTL_MS) return "expired";
  if (!row.userId) return "pending";
  const used = await db
    .update(s.loginTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(s.loginTokens.tokenHash, hashToken(token)), isNull(s.loginTokens.usedAt)))
    .returning({ h: s.loginTokens.tokenHash });
  return used.length ? row.userId : "expired";
}
