import "server-only";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema as s } from "@/db";

export async function getUserById(id: number) {
  "use cache";
  cacheLife("hours");
  cacheTag(`user-${id}`);
  const [u] = await db
    .select({ id: s.users.id, name: s.users.name, phone: s.users.phone, role: s.users.role, telegramId: s.users.telegramId })
    .from(s.users)
    .where(eq(s.users.id, id));
  return (u as typeof u | undefined) ?? null;
}

/** Telegram ma'lumoti bo'yicha foydalanuvchini topish yoki yaratish. */
export async function upsertTelegramUser(tg: { id: number; first_name?: string; last_name?: string; username?: string }) {
  const name = [tg.first_name, tg.last_name].filter(Boolean).join(" ") || tg.username || `Telegram ${tg.id}`;
  const [existing] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.telegramId, tg.id));
  if (existing) {
    await db.update(s.users).set({ name }).where(eq(s.users.id, existing.id));
    return existing.id;
  }
  const [created] = await db.insert(s.users).values({ telegramId: tg.id, name }).returning({ id: s.users.id });
  return created.id;
}
