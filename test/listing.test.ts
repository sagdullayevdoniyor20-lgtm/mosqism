import { beforeEach, describe, expect, it } from "vitest";
import { and, eq, gte } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { createListing, registerShop } from "@/app/actions/listing";
import { addToCart } from "@/app/actions/cart";
import { placeOrder } from "@/app/actions/order";
import { cookieJar, expectRedirect, form, loginAs, newBuyer, setCart } from "./helpers";

beforeEach(() => cookieJar.clear());

const shop = (over: Record<string, string> = {}) =>
  form({ lang: "uz", shopName: "Sergeli Avto", phone: "+998 90 111 22 33", address: "Toshkent, Sergeli bozori, 5-rasta", delivers: "1", ...over });

async function models() {
  return db.select({ id: s.models.id, slug: s.models.slug }).from(s.models);
}
async function leafCategory() {
  const [c] = await db.select({ id: s.categories.id }).from(s.categories).where(eq(s.categories.slug, "kolodka"));
  return c.id;
}

describe("do'kon ochish", () => {
  it("xaridor do'kon ochadi → sotuvchi bo'ladi, do'kon tasdiqlanmagan va demo emas", async () => {
    const userId = await newBuyer("Yangi sotuvchi");
    await loginAs(userId);
    expect(await expectRedirect(registerShop(null, shop()))).toBe("/uz/elon-berish");
    const [u] = await db.select({ role: s.users.role }).from(s.users).where(eq(s.users.id, userId));
    expect(u.role).toBe("seller");
    const [sel] = await db.select().from(s.sellers).where(eq(s.sellers.userId, userId));
    expect(sel).toMatchObject({ shopName: "Sergeli Avto", phone: "+998901112233", verified: false, demo: false, delivers: true });
  });

  it("noto'g'ri ma'lumot va kirmagan foydalanuvchi", async () => {
    expect(await registerShop(null, shop())).toMatchObject({ error: "auth" });
    await loginAs(await newBuyer());
    expect(await registerShop(null, shop({ phone: "123" }))).toMatchObject({ error: "phone", fields: { shopName: "Sergeli Avto" } });
    expect(await registerShop(null, shop({ address: "abc" }))).toMatchObject({ error: "address" });
  });
});

describe("e'lon berish", () => {
  async function newSeller() {
    const userId = await newBuyer("E'lonchi");
    await loginAs(userId);
    await expectRedirect(registerShop(null, shop({ shopName: `Do'kon ${userId}` })));
    const [sel] = await db.select({ id: s.sellers.id }).from(s.sellers).where(eq(s.sellers.userId, userId));
    return sel.id;
  }

  it("katalogda yo'q qism → yangi qism, tanlangan modellarga tasdiqlanmagan moslik, taklif", async () => {
    const sellerId = await newSeller();
    const ms = await models();
    const cobalt = ms.find((m) => m.slug === "cobalt")!;
    const url = await expectRedirect(
      createListing(
        null,
        form({
          lang: "uz", categoryId: await leafCategory(), nameUz: "Old kolodka keramik", brand: "Brembo",
          partNumber: "p85 123", price: "185 000", stock: "4", condition: "yangi", models: String(cobalt.id),
        }),
      ),
    );
    const partId = Number(url.match(/qism=(\d+)/)![1]);
    const [part] = await db.select().from(s.parts).where(eq(s.parts.id, partId));
    expect(part).toMatchObject({ partNumber: "P85 123", nameUz: "Old kolodka keramik", nameRu: "Old kolodka keramik" });
    const fits = await db.select().from(s.partFitments).where(eq(s.partFitments.partId, partId));
    expect(fits.length).toBeGreaterThan(0);
    expect(fits.every((f) => f.source === "sotuvchi" && !f.verified)).toBe(true);
    const [offer] = await db.select().from(s.offers).where(and(eq(s.offers.partId, partId), eq(s.offers.sellerId, sellerId)));
    expect(offer).toMatchObject({ price: 185000, stock: 4, active: true });
  });

  it("katalogdagi qism raqami → mavjud qismga taklif qo'shiladi (yangi qism yaratilmaydi)", async () => {
    const sellerId = await newSeller();
    const [existing] = await db.select({ id: s.parts.id, partNumber: s.parts.partNumber }).from(s.parts).limit(1);
    const before = (await db.select({ id: s.parts.id }).from(s.parts)).length;
    const ms = await models();
    const url = await expectRedirect(
      createListing(
        null,
        form({ lang: "uz", categoryId: await leafCategory(), nameUz: "Kolodka", brand: "GM", partNumber: existing.partNumber.toLowerCase(), price: "90000", stock: "2", condition: "bu_a", models: String(ms[0].id) }),
      ),
    );
    expect(url).toBe(`/uz/elon-berish?qism=${existing.id}`);
    expect((await db.select({ id: s.parts.id }).from(s.parts)).length).toBe(before);
    const [offer] = await db.select().from(s.offers).where(and(eq(s.offers.partId, existing.id), eq(s.offers.sellerId, sellerId)));
    expect(offer).toMatchObject({ price: 90000, condition: "bu_a" });
  });

  it("validatsiya: model tanlanmagan, narx noto'g'ri", async () => {
    await newSeller();
    const base = { lang: "uz", categoryId: await leafCategory(), nameUz: "Filtr", brand: "Mann", partNumber: "W712", price: "50000", stock: "1", condition: "yangi" };
    expect(await createListing(null, form(base))).toMatchObject({ error: "models" });
    const ms = await models();
    expect(await createListing(null, form({ ...base, models: String(ms[0].id), price: "50" }))).toMatchObject({ error: "price" });
  });

  it("xaridor e'lon bera olmaydi", async () => {
    await loginAs(await newBuyer());
    await expect(createListing(null, form({ lang: "uz" }))).rejects.toThrow("Forbidden");
  });
});

describe("namuna (demo) e'lonlar sotilmaydi", () => {
  it("demo do'kon taklifini savatga qo'shib ham, buyurtma berib ham bo'lmaydi", async () => {
    const [offer] = await db
      .select({ id: s.offers.id, sellerId: s.offers.sellerId })
      .from(s.offers)
      .where(and(eq(s.offers.active, true), gte(s.offers.stock, 2)))
      .limit(1);
    await db.update(s.sellers).set({ demo: true }).where(eq(s.sellers.id, offer.sellerId));
    await loginAs(await newBuyer());

    expect(await addToCart(null, form({ offerId: offer.id }))).toMatchObject({ ok: false });
    setCart({ [offer.id]: 1 });
    expect(await placeOrder(null, form({ lang: "uz", phone: "901234567", delivery: "olib_ketish", payment: "naqd" }))).toMatchObject({ error: "stock" });
    await db.update(s.sellers).set({ demo: false }).where(eq(s.sellers.id, offer.sellerId));
  });
});
