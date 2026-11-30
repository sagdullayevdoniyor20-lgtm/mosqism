import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema as s } from "@/db";

export type ItemStatus = (typeof s.orderStatusEnum.enumValues)[number];

/** Sotuvchi o'z qismlari uchun keyingi holat. */
export function nextStatus(status: ItemStatus, delivery: "olib_ketish" | "sotuvchi_yetkazadi"): ItemStatus | null {
  switch (status) {
    case "yangi":
      return "tasdiqlandi";
    case "tasdiqlandi":
      return "yigilmoqda";
    case "yigilmoqda":
      return delivery === "olib_ketish" ? "tayyor" : "yolda";
    case "tayyor":
    case "yolda":
      return "yetkazildi";
    default:
      return null;
  }
}

export async function getSellerStats(sellerId: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`seller-${sellerId}`, "offers");
  const [orders] = await db
    .select({
      newOrders: sql<number>`count(distinct ${s.orderItems.orderId}) filter (where ${s.orderItems.status} = 'yangi')`.mapWith(Number),
      revenue: sql<number>`coalesce(sum(${s.orderItems.qty} * ${s.orderItems.price}) filter (where ${s.orderItems.status} = 'yetkazildi'), 0)`.mapWith(Number),
    })
    .from(s.orderItems)
    .where(eq(s.orderItems.sellerId, sellerId));
  const [offers] = await db
    .select({
      active: sql<number>`count(*) filter (where ${s.offers.active} and ${s.offers.stock} > 0)`.mapWith(Number),
      outOfStock: sql<number>`count(*) filter (where ${s.offers.active} and ${s.offers.stock} = 0)`.mapWith(Number),
    })
    .from(s.offers)
    .where(eq(s.offers.sellerId, sellerId));
  return { ...orders, ...offers };
}

/** Sotuvchiga tegishli buyurtma qatorlari (yangilari birinchi). */
export async function getSellerOrderItems(sellerId: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`seller-${sellerId}`);
  return db
    .select({
      itemId: s.orderItems.id,
      orderId: s.orders.id,
      createdAt: s.orders.createdAt,
      delivery: s.orders.delivery,
      address: s.orders.address,
      paymentMethod: s.orders.paymentMethod,
      paymentStatus: s.orders.paymentStatus,
      buyer: s.users.name,
      phone: s.users.phone,
      status: s.orderItems.status,
      qty: s.orderItems.qty,
      price: s.orderItems.price,
      nameUz: s.parts.nameUz,
      nameRu: s.parts.nameRu,
      partNumber: s.parts.partNumber,
    })
    .from(s.orderItems)
    .innerJoin(s.orders, eq(s.orderItems.orderId, s.orders.id))
    .innerJoin(s.users, eq(s.orders.userId, s.users.id))
    .innerJoin(s.offers, eq(s.orderItems.offerId, s.offers.id))
    .innerJoin(s.parts, eq(s.offers.partId, s.parts.id))
    .where(eq(s.orderItems.sellerId, sellerId))
    .orderBy(desc(sql`${s.orderItems.status} = 'yangi'`), desc(s.orders.id), asc(s.orderItems.id))
    .limit(200);
}

export async function getSellerOffers(sellerId: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`seller-${sellerId}`, "offers");
  return db
    .select({
      id: s.offers.id,
      price: s.offers.price,
      stock: s.offers.stock,
      active: s.offers.active,
      condition: s.offers.condition,
      partId: s.parts.id,
      nameUz: s.parts.nameUz,
      nameRu: s.parts.nameRu,
      partNumber: s.parts.partNumber,
      brand: s.brands.name,
      topUntil: sql<Date | null>`(select max(pr."ends_at") from "promotions" pr where pr."offer_id" = "offers"."id" and pr."ends_at" > now())`.mapWith(
        (v) => (v ? new Date(v) : null),
      ),
    })
    .from(s.offers)
    .innerJoin(s.parts, eq(s.offers.partId, s.parts.id))
    .innerJoin(s.brands, eq(s.parts.brandId, s.brands.id))
    .where(and(eq(s.offers.sellerId, sellerId)))
    .orderBy(asc(s.parts.nameUz), asc(s.brands.name));
}
