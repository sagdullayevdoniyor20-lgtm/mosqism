import "server-only";
import { and, eq, isNotNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { getDictionary } from "@/i18n";
import { esc, sendMessage, siteUrl } from "@/lib/bot/api";
import { fmtPrice } from "@/lib/format";

type Status = (typeof s.orderStatusEnum.enumValues)[number];

/**
 * Buyurtma xabarnomalari (Telegram). Server action'larda after() ichida chaqiriladi —
 * javobni sekinlashtirmaydi va xato bo'lsa ham buyurtma buzilmaydi.
 * Xabar faqat Telegram orqali kirgan (telegram_id bor) foydalanuvchilarga boradi.
 */
export async function notifyNewOrder(orderId: number) {
  const rows = await db
    .select({
      sellerId: s.orderItems.sellerId,
      qty: s.orderItems.qty,
      price: s.orderItems.price,
      name: s.parts.nameUz,
      partNumber: s.parts.partNumber,
      chatId: s.users.telegramId,
      delivery: s.orders.delivery,
    })
    .from(s.orderItems)
    .innerJoin(s.orders, eq(s.orderItems.orderId, s.orders.id))
    .innerJoin(s.offers, eq(s.orderItems.offerId, s.offers.id))
    .innerJoin(s.parts, eq(s.offers.partId, s.parts.id))
    .innerJoin(s.sellers, eq(s.orderItems.sellerId, s.sellers.id))
    .leftJoin(s.users, eq(s.sellers.userId, s.users.id))
    .where(eq(s.orderItems.orderId, orderId));

  const bySeller = Map.groupBy(rows, (r) => r.sellerId);
  await Promise.all(
    [...bySeller.values()].map((items) => {
      const chatId = items[0].chatId;
      if (!chatId) return null;
      const sum = items.reduce((a, i) => a + i.qty * i.price, 0);
      const lines = items.map((i) => `• ${esc(i.name)} <code>${esc(i.partNumber)}</code> × ${i.qty}`).join("\n");
      const how = items[0].delivery === "sotuvchi_yetkazadi" ? "🚚 Yetkazib berish" : "🏪 Olib ketish";
      return sendMessage(
        chatId,
        `🆕 <b>Yangi buyurtma #${orderId}</b>\n${lines}\n\nJami: <b>${fmtPrice(sum)} so'm</b> · ${how}`,
        [[{ text: "Kabinetda ochish", url: `${siteUrl()}/uz/sotuvchi` }]],
      );
    }),
  );
}

/** Xaridorga: buyurtma holati o'zgardi. */
export async function notifyOrderStatus(orderId: number, status: Status) {
  const [row] = await db
    .select({ chatId: s.users.telegramId })
    .from(s.orders)
    .innerJoin(s.users, eq(s.orders.userId, s.users.id))
    .where(and(eq(s.orders.id, orderId), isNotNull(s.users.telegramId)));
  if (!row?.chatId) return;
  const t = await getDictionary("uz");
  const icon = status === "bekor" ? "❌" : status === "yetkazildi" ? "✅" : "📦";
  await sendMessage(row.chatId, `${icon} Buyurtma <b>#${orderId}</b>: ${esc(t.orders.status[status])}`, [
    [{ text: "Buyurtmani ko'rish", url: `${siteUrl()}/uz/buyurtmalar/${orderId}` }],
  ]);
}

/** Sotuvchilarga: xaridor buyurtmani bekor qildi. */
export async function notifyOrderCancelledByBuyer(orderId: number) {
  const rows = await db
    .selectDistinct({ chatId: s.users.telegramId })
    .from(s.orderItems)
    .innerJoin(s.sellers, eq(s.orderItems.sellerId, s.sellers.id))
    .innerJoin(s.users, eq(s.sellers.userId, s.users.id))
    .where(and(eq(s.orderItems.orderId, orderId), isNotNull(s.users.telegramId)));
  await Promise.all(rows.map((r) => sendMessage(r.chatId!, `❌ Buyurtma <b>#${orderId}</b> xaridor tomonidan bekor qilindi. Qoldiq qaytarildi.`)));
}
