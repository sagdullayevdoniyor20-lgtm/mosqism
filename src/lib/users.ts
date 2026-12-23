import "server-only";
import { and, eq, ne } from "drizzle-orm";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { db, schema as s } from "@/db";

export async function getUserById(id: number) {
  "use cache";
  cacheLife("hours");
  cacheTag(`user-${id}`);
  const [u] = await db
    .select({ id: s.users.id, name: s.users.name, phone: s.users.phone, role: s.users.role, telegramId: s.users.telegramId, googleSub: s.users.googleSub, email: s.users.email })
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

/** Google profili bo'yicha foydalanuvchini topish yoki yaratish (email bo'yicha birlashtirilmaydi). */
export async function upsertGoogleUser(g: { sub: string; email: string | null; name: string }) {
  const [existing] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.googleSub, g.sub));
  if (existing) {
    if (g.email) {
      await db.update(s.users).set({ email: g.email }).where(eq(s.users.id, existing.id));
      revalidateTag(`user-${existing.id}`, { expire: 0 });
    }
    return existing.id;
  }
  const [created] = await db
    .insert(s.users)
    .values({ googleSub: g.sub, email: g.email, name: g.name })
    .returning({ id: s.users.id });
  return created.id;
}

export type LinkResult = "ok" | "taken";

/**
 * Kirgan foydalanuvchiga Google hisobini ulash.
 * Shu Google hisobi boshqa foydalanuvchida bo'lsa — "taken": hisoblar birlashtirilmaydi.
 */
export async function linkGoogle(userId: number, g: { sub: string; email: string | null }): Promise<LinkResult> {
  const [owner] = await db
    .select({ id: s.users.id })
    .from(s.users)
    .where(and(eq(s.users.googleSub, g.sub), ne(s.users.id, userId)));
  if (owner) return "taken";
  try {
    await db.update(s.users).set({ googleSub: g.sub, email: g.email }).where(eq(s.users.id, userId));
  } catch {
    return "taken"; // parallel so'rov unique cheklovga urildi
  }
  revalidateTag(`user-${userId}`, { expire: 0 });
  return "ok";
}

/** Kirgan foydalanuvchiga Telegram hisobini ulash. Boshqa foydalanuvchida bo'lsa — "taken". */
export async function linkTelegram(userId: number, tg: { id: number }): Promise<LinkResult> {
  const [owner] = await db
    .select({ id: s.users.id })
    .from(s.users)
    .where(and(eq(s.users.telegramId, tg.id), ne(s.users.id, userId)));
  if (owner) return "taken";
  try {
    await db.update(s.users).set({ telegramId: tg.id }).where(eq(s.users.id, userId));
  } catch {
    return "taken";
  }
  revalidateTag(`user-${userId}`, { expire: 0 });
  return "ok";
}
