import "server-only";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema as s } from "@/db";
import { getCurrentUser, getSessionUserId } from "@/lib/session";

/** Foydalanuvchiga bog'langan do'kon (sotuvchi kabineti uchun). */
export async function getSellerByUser(userId: number) {
  "use cache";
  cacheLife("hours");
  cacheTag(`user-${userId}`);
  const [row] = await db
    .select({ id: s.sellers.id, shopName: s.sellers.shopName, verified: s.sellers.verified, delivers: s.sellers.delivers })
    .from(s.sellers)
    .where(eq(s.sellers.userId, userId));
  return (row as typeof row | undefined) ?? null;
}

/** Sahifa uchun: sotuvchi yoki null. */
export async function getSellerContext() {
  const user = await getCurrentUser();
  if (!user || user.role !== "seller") return null;
  const seller = await getSellerByUser(user.id);
  return seller ? { user, seller } : null;
}

/** Server Action uchun: sotuvchi bo'lmasa — xato. Har safar bazadan qayta tekshiriladi. */
export async function requireSeller() {
  const userId = await getSessionUserId();
  if (!userId) throw new Error("Unauthorized");
  const [row] = await db
    .select({ sellerId: s.sellers.id, role: s.users.role })
    .from(s.users)
    .innerJoin(s.sellers, eq(s.sellers.userId, s.users.id))
    .where(eq(s.users.id, userId));
  if (!row || row.role !== "seller") throw new Error("Forbidden");
  return { userId, sellerId: row.sellerId };
}

export async function requireAdmin() {
  const userId = await getSessionUserId();
  if (!userId) throw new Error("Unauthorized");
  const [row] = await db.select({ role: s.users.role }).from(s.users).where(eq(s.users.id, userId));
  if (row?.role !== "admin") throw new Error("Forbidden");
  return { userId };
}
