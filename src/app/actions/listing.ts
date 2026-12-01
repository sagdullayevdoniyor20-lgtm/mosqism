"use server";

import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { after } from "next/server";
import { db, schema as s } from "@/db";
import { getSessionUserId } from "@/lib/session";
import { requireSeller } from "@/lib/auth";
import { esc, sendMessage, siteUrl } from "@/lib/bot/api";

const lang = (v: FormDataEntryValue | null) => (v === "ru" ? "ru" : "uz");
const str = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? "").trim().replace(/\s+/g, " ").slice(0, max);

// ── Do'kon ochish ────────────────────────────────────────

export type ShopError = "auth" | "shopName" | "phone" | "address" | "role";
export type ShopState = { error: ShopError; fields: Record<string, string> } | null;

/** Xaridor → sotuvchi: do'kon yaratiladi (tasdiqlanmagan), admin Telegram'da xabar oladi. */
export async function registerShop(_prev: ShopState, formData: FormData): Promise<ShopState> {
  const l = lang(formData.get("lang"));
  const userId = await getSessionUserId();
  const fields = { shopName: str(formData, "shopName", 80), phone: str(formData, "phone", 30), address: str(formData, "address", 200) };
  if (!userId) return { error: "auth", fields };

  const [user] = await db.select({ role: s.users.role }).from(s.users).where(eq(s.users.id, userId));
  if (!user || user.role === "admin") return { error: "role", fields };
  if (fields.shopName.length < 2) return { error: "shopName", fields };
  const digits = fields.phone.replace(/\D/g, "");
  const phone = digits.length === 9 ? `998${digits}` : digits;
  if (!/^998\d{9}$/.test(phone)) return { error: "phone", fields };
  if (fields.address.length < 5) return { error: "address", fields };

  const [existing] = await db.select({ id: s.sellers.id }).from(s.sellers).where(eq(s.sellers.userId, userId));
  if (!existing) {
    await db.transaction(async (tx) => {
      await tx.insert(s.sellers).values({
        userId,
        shopName: fields.shopName,
        phone: `+${phone}`,
        address: fields.address,
        delivers: formData.get("delivers") === "1",
      });
      await tx.update(s.users).set({ role: "seller" }).where(eq(s.users.id, userId));
    });
    after(() => notifyAdminsNewShop(fields.shopName, fields.address));
  }
  updateTag(`user-${userId}`);
  updateTag("admin");
  redirect(`/${l}/elon-berish`);
}

async function notifyAdminsNewShop(shopName: string, address: string) {
  const admins = await db
    .select({ chatId: s.users.telegramId })
    .from(s.users)
    .where(and(eq(s.users.role, "admin"), isNotNull(s.users.telegramId)));
  await Promise.all(
    admins.map((a) =>
      sendMessage(a.chatId!, `🏪 <b>Yangi do'kon</b>: ${esc(shopName)}\n📍 ${esc(address)}\n\nTasdiqlash kutilmoqda.`, [
        [{ text: "Admin panel", url: `${siteUrl()}/uz/admin` }],
      ]),
    ),
  );
}

// ── E'lon (taklif) qo'shish ──────────────────────────────

export type ListingError = "models" | "category" | "name" | "brand" | "partNumber" | "price" | "stock";
export type ListingState = { error: ListingError; fields: Record<string, string | string[]> } | null;

const CONDITIONS = ["yangi", "bu_a", "bu_b", "bu_c"] as const;

/**
 * Sotuvchi e'loni: qism raqami katalogda bo'lsa — shunga taklif qo'shiladi;
 * bo'lmasa yangi qism yaratiladi, tanlangan modellarga moslik "sotuvchi aytgan" (tasdiqlanmagan) bo'lib
 * admin navbatiga tushadi.
 */
export async function createListing(_prev: ListingState, formData: FormData): Promise<ListingState> {
  const { sellerId } = await requireSeller();
  const l = lang(formData.get("lang"));
  const modelIds = formData.getAll("models").map(Number).filter((n) => Number.isSafeInteger(n) && n > 0).slice(0, 20);
  const fields = {
    models: modelIds.map(String),
    categoryId: str(formData, "categoryId", 10),
    nameUz: str(formData, "nameUz", 120),
    nameRu: str(formData, "nameRu", 120),
    brand: str(formData, "brand", 40),
    partNumber: str(formData, "partNumber", 40).toUpperCase(),
    price: str(formData, "price", 12),
    stock: str(formData, "stock", 6),
    condition: str(formData, "condition", 4),
  };
  const fail = (error: ListingError): ListingState => ({ error, fields });

  if (modelIds.length === 0) return fail("models");
  const categoryId = Number(fields.categoryId);
  const [cat] = Number.isSafeInteger(categoryId)
    ? await db.select({ id: s.categories.id }).from(s.categories).where(and(eq(s.categories.id, categoryId), isNotNull(s.categories.parentId)))
    : [];
  if (!cat) return fail("category");
  if (fields.nameUz.length < 3) return fail("name");
  if (fields.brand.length < 2) return fail("brand");
  if (!/^[A-Z0-9][A-Z0-9 .\-/]{2,39}$/.test(fields.partNumber)) return fail("partNumber");
  const price = Number(fields.price.replace(/[\s']/g, ""));
  if (!Number.isInteger(price) || price < 1000 || price > 100_000_000) return fail("price");
  const stock = Number(fields.stock || 1);
  if (!Number.isInteger(stock) || stock < 0 || stock > 10_000) return fail("stock");
  const condition = (CONDITIONS as readonly string[]).includes(fields.condition) ? (fields.condition as (typeof CONDITIONS)[number]) : "yangi";

  const mods = await db
    .select({ id: s.modifications.id })
    .from(s.modifications)
    .innerJoin(s.generations, eq(s.modifications.generationId, s.generations.id))
    .where(inArray(s.generations.modelId, modelIds));
  if (mods.length === 0) return fail("models");

  const partId = await db.transaction(async (tx) => {
    // Qism raqami katalogda bormi (brendidan qat'i nazar; avval shu brend)
    const found = await tx
      .select({ id: s.parts.id, brand: s.brands.name })
      .from(s.parts)
      .innerJoin(s.brands, eq(s.parts.brandId, s.brands.id))
      .where(sql`upper(${s.parts.partNumber}) = ${fields.partNumber}`);
    let part = found.find((p) => p.brand.toLowerCase() === fields.brand.toLowerCase()) ?? found[0];

    if (!part) {
      let [brand] = await tx.select({ id: s.brands.id }).from(s.brands).where(sql`lower(${s.brands.name}) = ${fields.brand.toLowerCase()}`);
      if (!brand) [brand] = await tx.insert(s.brands).values({ name: fields.brand, isOem: false }).returning({ id: s.brands.id });
      const [created] = await tx
        .insert(s.parts)
        .values({
          categoryId: cat.id,
          brandId: brand.id,
          partNumber: fields.partNumber,
          nameUz: fields.nameUz,
          nameRu: fields.nameRu || fields.nameUz,
        })
        .returning({ id: s.parts.id });
      part = { id: created.id, brand: fields.brand };
    }

    await tx
      .insert(s.partFitments)
      .values(mods.map((m) => ({ partId: part.id, modificationId: m.id, source: "sotuvchi" as const, verified: false })))
      .onConflictDoNothing();

    const [offer] = await tx
      .select({ id: s.offers.id })
      .from(s.offers)
      .where(and(eq(s.offers.sellerId, sellerId), eq(s.offers.partId, part.id), eq(s.offers.condition, condition)));
    if (offer) await tx.update(s.offers).set({ price, stock, active: true }).where(eq(s.offers.id, offer.id));
    else await tx.insert(s.offers).values({ sellerId, partId: part.id, price, stock, condition });
    return part.id;
  });

  updateTag(`seller-${sellerId}`);
  updateTag("offers");
  updateTag("admin");
  redirect(`/${l}/elon-berish?qism=${partId}`);
}
