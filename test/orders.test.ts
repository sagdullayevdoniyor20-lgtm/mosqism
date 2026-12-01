import { beforeEach, describe, expect, it } from "vitest";
import { and, asc, eq, gte, ne } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { cancelOrder, placeOrder } from "@/app/actions/order";
import { advanceOrderItems } from "@/app/actions/seller";
import { nextStatus } from "@/lib/seller";
import { cookieJar, expectRedirect, form, loginAs, newBuyer, offerStock, setCart } from "./helpers";

const checkout = (over: Record<string, string> = {}) =>
  form({ lang: "uz", phone: "90 123 45 67", delivery: "olib_ketish", payment: "naqd", address: "", ...over });

/** Ikki xil sotuvchidan, qoldig'i yetarli ikkita taklif */
async function twoSellerOffers(minStock = 3) {
  const rows = await db
    .select({ id: s.offers.id, sellerId: s.offers.sellerId, price: s.offers.price, delivers: s.sellers.delivers })
    .from(s.offers)
    .innerJoin(s.sellers, eq(s.offers.sellerId, s.sellers.id))
    .where(and(eq(s.offers.active, true), gte(s.offers.stock, minStock)))
    .orderBy(asc(s.offers.id));
  const a = rows[0];
  const b = rows.find((r) => r.sellerId !== a.sellerId)!;
  return [a, b] as const;
}

const orderIdFrom = (url: string) => Number(url.match(/buyurtmalar\/(\d+)/)?.[1] ?? url.match(/tolov\/(\d+)/)?.[1]);

beforeEach(() => cookieJar.clear());

describe("placeOrder — buyurtma va sotuvchilarga bo'linishi", () => {
  it("kirmagan foydalanuvchi buyurtma bera olmaydi", async () => {
    expect(await placeOrder(null, checkout())).toEqual({ error: "auth" });
  });

  it("telefon raqami tekshiriladi", async () => {
    await loginAs(await newBuyer());
    expect(await placeOrder(null, checkout({ phone: "12345" }))).toMatchObject({ error: "phone" });
  });

  it("bo'sh savat", async () => {
    await loginAs(await newBuyer());
    expect(await placeOrder(null, checkout())).toEqual({ error: "empty" });
  });

  it("savat sotuvchilar bo'yicha order_items'ga bo'linadi, qoldiq kamayadi, savat tozalanadi", async () => {
    const buyer = await newBuyer();
    await loginAs(buyer);
    const [a, b] = await twoSellerOffers();
    const [stockA, stockB] = [await offerStock(a.id), await offerStock(b.id)];
    setCart({ [a.id]: 2, [b.id]: 1 });

    const url = await expectRedirect(placeOrder(null, checkout()));
    expect(url).toMatch(/^\/uz\/buyurtmalar\/\d+\?yangi=1$/); // naqd → to'lov sahifasisiz
    const orderId = orderIdFrom(url);

    const [order] = await db.select().from(s.orders).where(eq(s.orders.id, orderId));
    expect(order).toMatchObject({ userId: buyer, status: "yangi", paymentMethod: "naqd", total: a.price * 2 + b.price });

    const items = await db.select().from(s.orderItems).where(eq(s.orderItems.orderId, orderId)).orderBy(asc(s.orderItems.offerId));
    expect(items.map((i) => [i.offerId, i.sellerId, i.qty, i.price])).toEqual(
      [
        [a.id, a.sellerId, 2, a.price],
        [b.id, b.sellerId, 1, b.price],
      ].sort((x, y) => x[0] - y[0]),
    );
    expect(new Set(items.map((i) => i.sellerId)).size).toBe(2);

    expect(await offerStock(a.id)).toBe(stockA - 2);
    expect(await offerStock(b.id)).toBe(stockB - 1);
    expect(cookieJar.has("cart")).toBe(false);

    const log = await db.select().from(s.orderStatusLog).where(eq(s.orderStatusLog.orderId, orderId));
    expect(log.map((l) => l.status)).toEqual(["yangi"]);
    const [u] = await db.select({ phone: s.users.phone }).from(s.users).where(eq(s.users.id, buyer));
    expect(u.phone).toBe("+998901234567");
  });

  it("Click/Payme tanlansa — TEST to'lov sahifasiga", async () => {
    await loginAs(await newBuyer());
    const [a] = await twoSellerOffers(1);
    setCart({ [a.id]: 1 });
    expect(await expectRedirect(placeOrder(null, checkout({ payment: "click" })))).toMatch(/^\/uz\/tolov\/\d+$/);
  });

  it("qoldiq yetmasa — xato, buyurtma yaratilmaydi, qoldiq o'zgarmaydi", async () => {
    await loginAs(await newBuyer());
    const [a, b] = await twoSellerOffers();
    const stockA = await offerStock(a.id);
    const stockB = await offerStock(b.id);
    await db.update(s.offers).set({ stock: 1 }).where(eq(s.offers.id, b.id));
    setCart({ [a.id]: 1, [b.id]: 2 });
    const ordersBefore = (await db.select({ id: s.orders.id }).from(s.orders)).length;

    expect(await placeOrder(null, checkout())).toMatchObject({ error: "stock" });
    expect((await db.select({ id: s.orders.id }).from(s.orders)).length).toBe(ordersBefore);
    expect(await offerStock(a.id)).toBe(stockA);
    await db.update(s.offers).set({ stock: stockB }).where(eq(s.offers.id, b.id));
  });

  it("yetkazib bermaydigan sotuvchi bilan 'yetkazish' tanlab bo'lmaydi", async () => {
    await loginAs(await newBuyer());
    const [noDelivery] = await db
      .select({ id: s.offers.id })
      .from(s.offers)
      .innerJoin(s.sellers, eq(s.offers.sellerId, s.sellers.id))
      .where(and(eq(s.sellers.delivers, false), eq(s.offers.active, true), gte(s.offers.stock, 1)))
      .limit(1);
    setCart({ [noDelivery.id]: 1 });
    expect(await placeOrder(null, checkout({ delivery: "sotuvchi_yetkazadi", address: "Toshkent, Chilonzor 1" }))).toMatchObject({
      error: "noDelivery",
    });
    expect(await placeOrder(null, checkout({ delivery: "sotuvchi_yetkazadi", address: "" }))).toMatchObject({ error: "address" });
  });
});

describe("bekor qilish va sotuvchi holatlari", () => {
  async function orderFromTwoSellers() {
    const buyer = await newBuyer();
    await loginAs(buyer);
    const [a, b] = await twoSellerOffers();
    setCart({ [a.id]: 1, [b.id]: 1 });
    const orderId = orderIdFrom(await expectRedirect(placeOrder(null, checkout())));
    return { buyer, orderId, a, b };
  }

  /** Sotuvchi uchun login: do'konga bog'langan user bo'lmasa — yaratamiz */
  async function loginSeller(sellerId: number) {
    const [sel] = await db.select({ userId: s.sellers.userId }).from(s.sellers).where(eq(s.sellers.id, sellerId));
    let userId = sel.userId;
    if (!userId) {
      [{ id: userId }] = await db.insert(s.users).values({ name: `Sotuvchi ${sellerId}`, role: "seller" }).returning({ id: s.users.id });
      await db.update(s.sellers).set({ userId }).where(eq(s.sellers.id, sellerId));
    }
    cookieJar.clear();
    await loginAs(userId!);
  }

  const orderStatus = async (id: number) => (await db.select({ st: s.orders.status }).from(s.orders).where(eq(s.orders.id, id)))[0].st;
  const itemStatuses = async (id: number) =>
    Object.fromEntries((await db.select().from(s.orderItems).where(eq(s.orderItems.orderId, id))).map((i) => [i.sellerId, i.status]));

  it("xaridor 'yangi' buyurtmani bekor qilsa — qoldiq qaytadi", async () => {
    const { orderId, a, b } = await orderFromTwoSellers();
    const [stockA, stockB] = [await offerStock(a.id), await offerStock(b.id)];

    await expectRedirect(cancelOrder(form({ lang: "uz", orderId })));
    expect(await orderStatus(orderId)).toBe("bekor");
    expect(await offerStock(a.id)).toBe(stockA + 1);
    expect(await offerStock(b.id)).toBe(stockB + 1);
  });

  it("boshqa odamning buyurtmasini bekor qilib bo'lmaydi", async () => {
    const { orderId } = await orderFromTwoSellers();
    cookieJar.clear();
    await loginAs(await newBuyer("Begona"));
    await expectRedirect(cancelOrder(form({ lang: "uz", orderId })));
    expect(await orderStatus(orderId)).toBe("yangi");
  });

  it("har sotuvchi faqat o'z qismini yuritadi; umumiy holat — eng orqada qolgani", async () => {
    const { orderId, a, b } = await orderFromTwoSellers();

    await loginSeller(a.sellerId);
    await advanceOrderItems(form({ orderId }));
    expect(await itemStatuses(orderId)).toEqual({ [a.sellerId]: "tasdiqlandi", [b.sellerId]: "yangi" });
    expect(await orderStatus(orderId)).toBe("yangi");

    await loginSeller(b.sellerId);
    await advanceOrderItems(form({ orderId }));
    expect(await orderStatus(orderId)).toBe("tasdiqlandi");

    // B o'z qismini bekor qiladi → qoldiq qaytadi, buyurtma A bo'yicha davom etadi
    const stockB = await offerStock(b.id);
    await advanceOrderItems(form({ orderId, cancel: "1" }));
    expect(await offerStock(b.id)).toBe(stockB + 1);
    expect(await itemStatuses(orderId)).toEqual({ [a.sellerId]: "tasdiqlandi", [b.sellerId]: "bekor" });
    expect(await orderStatus(orderId)).toBe("tasdiqlandi");

    // A oxirigacha: tasdiqlandi → yig'ilmoqda → tayyor (olib ketish) → yetkazildi
    await loginSeller(a.sellerId);
    for (const expected of ["yigilmoqda", "tayyor", "yetkazildi"]) {
      await advanceOrderItems(form({ orderId }));
      expect(await orderStatus(orderId)).toBe(expected);
    }
    await advanceOrderItems(form({ orderId })); // yakunlangan — o'zgarmaydi
    expect(await orderStatus(orderId)).toBe("yetkazildi");
  });

  it("oddiy xaridor sotuvchi actionini chaqira olmaydi", async () => {
    const { orderId } = await orderFromTwoSellers();
    await expect(advanceOrderItems(form({ orderId }))).rejects.toThrow("Forbidden");
    expect(await orderStatus(orderId)).toBe("yangi");
  });

  it("hamma sotuvchi bekor qilsa — buyurtma ham bekor", async () => {
    const { orderId, a, b } = await orderFromTwoSellers();
    for (const sel of [a.sellerId, b.sellerId]) {
      await loginSeller(sel);
      await advanceOrderItems(form({ orderId, cancel: "1" }));
    }
    expect(await orderStatus(orderId)).toBe("bekor");
    const others = await db.select().from(s.orderItems).where(and(eq(s.orderItems.orderId, orderId), ne(s.orderItems.status, "bekor")));
    expect(others).toEqual([]);
  });
});

describe("nextStatus", () => {
  it("olib ketish va yetkazish zanjirlari", () => {
    const chain = (d: "olib_ketish" | "sotuvchi_yetkazadi") => {
      const out: string[] = [];
      for (let st: ReturnType<typeof nextStatus> = "yangi"; st; st = nextStatus(st, d)) out.push(st);
      return out;
    };
    expect(chain("olib_ketish")).toEqual(["yangi", "tasdiqlandi", "yigilmoqda", "tayyor", "yetkazildi"]);
    expect(chain("sotuvchi_yetkazadi")).toEqual(["yangi", "tasdiqlandi", "yigilmoqda", "yolda", "yetkazildi"]);
    expect(nextStatus("bekor", "olib_ketish")).toBeNull();
  });
});
