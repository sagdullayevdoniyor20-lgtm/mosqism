import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema as s } from "@/db";

export async function getUserOrders(userId: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`orders-${userId}`);
  return db
    .select({
      id: s.orders.id,
      status: s.orders.status,
      total: s.orders.total,
      paymentMethod: s.orders.paymentMethod,
      paymentStatus: s.orders.paymentStatus,
      delivery: s.orders.delivery,
      createdAt: s.orders.createdAt,
    })
    .from(s.orders)
    .where(eq(s.orders.userId, userId))
    .orderBy(desc(s.orders.id));
}

/** Buyurtma — faqat egasiga (userId tekshiriladi). */
export async function getUserOrder(orderId: number, userId: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`orders-${userId}`);
  const [order] = await db
    .select()
    .from(s.orders)
    .where(and(eq(s.orders.id, orderId), eq(s.orders.userId, userId)));
  if (!order) return null;

  const items = await db
    .select({
      id: s.orderItems.id,
      qty: s.orderItems.qty,
      price: s.orderItems.price,
      status: s.orderItems.status,
      partId: s.parts.id,
      nameUz: s.parts.nameUz,
      nameRu: s.parts.nameRu,
      partNumber: s.parts.partNumber,
      brand: s.brands.name,
      sellerId: s.sellers.id,
      seller: s.sellers.shopName,
      address: s.sellers.address,
      phone: s.sellers.phone,
    })
    .from(s.orderItems)
    .innerJoin(s.offers, eq(s.orderItems.offerId, s.offers.id))
    .innerJoin(s.parts, eq(s.offers.partId, s.parts.id))
    .innerJoin(s.brands, eq(s.parts.brandId, s.brands.id))
    .innerJoin(s.sellers, eq(s.orderItems.sellerId, s.sellers.id))
    .where(eq(s.orderItems.orderId, orderId))
    .orderBy(asc(s.sellers.id), asc(s.orderItems.id));

  const log = await db
    .select({ status: s.orderStatusLog.status, at: s.orderStatusLog.at })
    .from(s.orderStatusLog)
    .where(eq(s.orderStatusLog.orderId, orderId))
    .orderBy(asc(s.orderStatusLog.id));

  return { ...order, items, log };
}

export type UserOrder = NonNullable<Awaited<ReturnType<typeof getUserOrder>>>;
