"use server";

import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { after } from "next/server";
import { db, schema as s } from "@/db";
import { readCart, writeCart } from "@/lib/cart";
import { getSessionUserId } from "@/lib/session";
import { getGarageModId } from "@/lib/garage";
import { notifyNewOrder, notifyOrderCancelledByBuyer } from "@/lib/notify";

export type CheckoutState = { error?: CheckoutError; fields?: Record<string, string> } | null;
export type CheckoutError =
  | "auth"
  | "empty"
  | "phone"
  | "address"
  | "noDelivery"
  | "stock"
  | "payment";

class StockError extends Error {}

const lang = (v: FormDataEntryValue | null) => (v === "ru" ? "ru" : "uz");

/** Buyurtma berish: savat → order + sotuvchilar bo'yicha order_items, qoldiq kamaytiriladi. */
export async function placeOrder(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const l = lang(formData.get("lang"));
  const userId = await getSessionUserId();
  if (!userId) return { error: "auth" };

  const fields = {
    phone: String(formData.get("phone") ?? "").trim(),
    address: String(formData.get("address") ?? "").trim().slice(0, 300),
    delivery: String(formData.get("delivery") ?? ""),
    payment: String(formData.get("payment") ?? ""),
  };

  // +998 XX XXX XX XX
  const digits = fields.phone.replace(/\D/g, "");
  const phone = digits.length === 9 ? `998${digits}` : digits;
  if (!/^998\d{9}$/.test(phone)) return { error: "phone", fields };

  const delivery = fields.delivery === "sotuvchi_yetkazadi" ? "sotuvchi_yetkazadi" : "olib_ketish";
  if (delivery === "sotuvchi_yetkazadi" && fields.address.length < 5) return { error: "address", fields };
  if (!["naqd", "click", "payme"].includes(fields.payment)) return { error: "payment", fields };
  const paymentMethod = fields.payment as "naqd" | "click" | "payme";

  const cart = await readCart();
  const ids = Object.keys(cart).map(Number);
  if (ids.length === 0) return { error: "empty" };

  const offers = await db
    .select({ id: s.offers.id, price: s.offers.price, stock: s.offers.stock, sellerId: s.offers.sellerId, delivers: s.sellers.delivers })
    .from(s.offers)
    .innerJoin(s.sellers, eq(s.offers.sellerId, s.sellers.id))
    .where(and(inArray(s.offers.id, ids), eq(s.offers.active, true), eq(s.sellers.demo, false)));
  if (offers.length !== ids.length || offers.some((o) => o.stock < cart[o.id])) return { error: "stock", fields };
  if (delivery === "sotuvchi_yetkazadi" && offers.some((o) => !o.delivers)) return { error: "noDelivery", fields };

  const total = offers.reduce((sum, o) => sum + o.price * cart[o.id], 0);
  const modificationId = await getGarageModId();

  let orderId: number;
  try {
    orderId = await db.transaction(async (tx) => {
      const [order] = await tx
        .insert(s.orders)
        .values({
          userId,
          modificationId,
          total,
          delivery,
          address: delivery === "sotuvchi_yetkazadi" ? fields.address : null,
          paymentMethod,
        })
        .returning({ id: s.orders.id });

      for (const o of offers) {
        const qty = cart[o.id];
        // Qoldiqni atomar kamaytirish: yetmasa — tranzaksiya bekor
        const updated = await tx
          .update(s.offers)
          .set({ stock: sql`${s.offers.stock} - ${qty}` })
          .where(and(eq(s.offers.id, o.id), gte(s.offers.stock, qty)))
          .returning({ id: s.offers.id });
        if (updated.length === 0) throw new StockError();
        await tx.insert(s.orderItems).values({ orderId: order.id, offerId: o.id, sellerId: o.sellerId, qty, price: o.price });
      }
      await tx.insert(s.orderStatusLog).values({ orderId: order.id, status: "yangi", byUserId: userId });
      await tx.update(s.users).set({ phone: `+${phone}` }).where(eq(s.users.id, userId));
      return order.id;
    });
  } catch (e) {
    if (e instanceof StockError) return { error: "stock", fields };
    throw e;
  }

  await writeCart({});
  after(() => notifyNewOrder(orderId));
  updateTag("offers");
  updateTag(`orders-${userId}`);
  updateTag(`user-${userId}`);
  redirect(paymentMethod === "naqd" ? `/${l}/buyurtmalar/${orderId}?yangi=1` : `/${l}/tolov/${orderId}`);
}

async function ownedOrder(formData: FormData) {
  const userId = await getSessionUserId();
  const orderId = Number(formData.get("orderId"));
  if (!userId || !Number.isSafeInteger(orderId)) return null;
  const [order] = await db
    .select({ id: s.orders.id, status: s.orders.status, paymentStatus: s.orders.paymentStatus, paymentMethod: s.orders.paymentMethod })
    .from(s.orders)
    .where(and(eq(s.orders.id, orderId), eq(s.orders.userId, userId)));
  return order ? { ...order, userId } : null;
}

/** TEST to'lov: haqiqiy pul o'tmaydi, faqat statusni "to'landi" qiladi. */
export async function confirmTestPayment(formData: FormData) {
  const l = lang(formData.get("lang"));
  const order = await ownedOrder(formData);
  if (!order) redirect(`/${l}`);
  if (order.paymentMethod !== "naqd" && order.paymentStatus === "kutilmoqda" && order.status !== "bekor") {
    await db.update(s.orders).set({ paymentStatus: "tolandi" }).where(eq(s.orders.id, order.id));
    updateTag(`orders-${order.userId}`);
  }
  redirect(`/${l}/buyurtmalar/${order.id}?yangi=1`);
}

/** Xaridor bekor qilishi: faqat "yangi" holatda; qoldiq qaytariladi, to'langan bo'lsa — "qaytarildi". */
export async function cancelOrder(formData: FormData) {
  const l = lang(formData.get("lang"));
  const order = await ownedOrder(formData);
  if (!order) redirect(`/${l}`);
  if (order.status === "yangi") {
    await db.transaction(async (tx) => {
      const items = await tx
        .select({ offerId: s.orderItems.offerId, qty: s.orderItems.qty })
        .from(s.orderItems)
        .where(eq(s.orderItems.orderId, order.id));
      for (const it of items) {
        await tx.update(s.offers).set({ stock: sql`${s.offers.stock} + ${it.qty}` }).where(eq(s.offers.id, it.offerId));
      }
      await tx.update(s.orderItems).set({ status: "bekor" }).where(eq(s.orderItems.orderId, order.id));
      await tx
        .update(s.orders)
        .set({ status: "bekor", paymentStatus: order.paymentStatus === "tolandi" ? "qaytarildi" : order.paymentStatus })
        .where(eq(s.orders.id, order.id));
      await tx.insert(s.orderStatusLog).values({ orderId: order.id, status: "bekor", byUserId: order.userId });
    });
    after(() => notifyOrderCancelledByBuyer(order.id));
    updateTag("offers");
    updateTag(`orders-${order.userId}`);
  }
  redirect(`/${l}/buyurtmalar/${order.id}`);
}
