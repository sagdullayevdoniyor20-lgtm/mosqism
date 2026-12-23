import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema as s } from "@/db";

const pc = alias(s.categories, "pc");

export type VehicleOption = {
  modelId: number;
  model: string;
  mods: { id: number; label: string; years: string }[];
};

function years(from: number, to: number | null, now: string) {
  return `${from}–${to ?? now}`;
}

/** Mashina tanlash uchun daraxt: model → modifikatsiyalar */
export async function getVehicleTree(fuelLabels: Record<string, string>, nowLabel: string): Promise<VehicleOption[]> {
  "use cache";
  cacheLife("hours");
  const rows = await db
    .select({
      modelId: s.models.id,
      model: s.models.name,
      modId: s.modifications.id,
      engine: s.modifications.engine,
      fuel: s.modifications.fuel,
      tr: s.modifications.transmission,
      from: s.generations.yearFrom,
      to: s.generations.yearTo,
    })
    .from(s.modifications)
    .innerJoin(s.generations, eq(s.modifications.generationId, s.generations.id))
    .innerJoin(s.models, eq(s.generations.modelId, s.models.id))
    .orderBy(asc(s.models.name), asc(s.modifications.id));

  const map = new Map<number, VehicleOption>();
  for (const r of rows) {
    if (!map.has(r.modelId)) map.set(r.modelId, { modelId: r.modelId, model: r.model, mods: [] });
    map.get(r.modelId)!.mods.push({
      id: r.modId,
      label: `${r.engine} · ${fuelLabels[r.fuel] ?? r.fuel} · ${r.tr}`,
      years: years(r.from, r.to, nowLabel),
    });
  }
  return [...map.values()];
}

export async function getModification(id: number) {
  "use cache";
  cacheLife("hours");
  const [row] = await db
    .select({
      id: s.modifications.id,
      make: s.makes.name,
      modelId: s.models.id,
      model: s.models.name,
      engine: s.modifications.engine,
      fuel: s.modifications.fuel,
      tr: s.modifications.transmission,
      from: s.generations.yearFrom,
      to: s.generations.yearTo,
    })
    .from(s.modifications)
    .innerJoin(s.generations, eq(s.modifications.generationId, s.generations.id))
    .innerJoin(s.models, eq(s.generations.modelId, s.models.id))
    .innerJoin(s.makes, eq(s.models.makeId, s.makes.id))
    .where(eq(s.modifications.id, id));
  return (row as typeof row | undefined) ?? null;
}

/** ⭐ Asosiy so'rov: tanlangan modifikatsiyaga mos qismlar + eng arzon narx */
export async function getFittingParts(modificationId: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag("offers");
  const parent = sql<string>`coalesce(${pc.slug}, ${s.categories.slug})`;
  return db
    .select({
      id: s.parts.id,
      partNumber: s.parts.partNumber,
      nameUz: s.parts.nameUz,
      nameRu: s.parts.nameRu,
      brand: s.brands.name,
      isOem: s.brands.isOem,
      catUz: s.categories.nameUz,
      catRu: s.categories.nameRu,
      parentSlug: parent,
      parentUz: sql<string>`coalesce(${pc.nameUz}, ${s.categories.nameUz})`,
      parentRu: sql<string>`coalesce(${pc.nameRu}, ${s.categories.nameRu})`,
      verified: s.partFitments.verified,
      position: s.partFitments.position,
      minPrice: sql<number | null>`min(${s.offers.price}) filter (where ${s.offers.active} and ${s.offers.stock} > 0)`.mapWith((v) => (v === null ? null : Number(v))),
      sellers: sql<number>`count(distinct ${s.offers.sellerId}) filter (where ${s.offers.active} and ${s.offers.stock} > 0)`.mapWith(Number),
    })
    .from(s.partFitments)
    .innerJoin(s.parts, eq(s.partFitments.partId, s.parts.id))
    .innerJoin(s.brands, eq(s.parts.brandId, s.brands.id))
    .innerJoin(s.categories, eq(s.parts.categoryId, s.categories.id))
    .leftJoin(pc, eq(pc.id, s.categories.parentId))
    .leftJoin(s.offers, eq(s.offers.partId, s.parts.id))
    .where(eq(s.partFitments.modificationId, modificationId))
    .groupBy(s.parts.id, s.brands.id, s.categories.id, pc.slug, pc.nameUz, pc.nameRu, s.partFitments.partId, s.partFitments.modificationId)
    .orderBy(asc(s.categories.id), asc(s.parts.nameUz), desc(s.brands.isOem), asc(sql`min(${s.offers.price})`));
}

export type FittingPart = Awaited<ReturnType<typeof getFittingParts>>[number];

// ── Sitemap ──────────────────────────────────────────────

/**
 * Sitemap'ga kiradigan qismlar: kamida bitta faol, namuna bo'lmagan (sellers.demo = false) taklifi bor.
 * Namuna e'lonlar ("sotilmaydi") Google'ga taklif qilinmaydi.
 */
export async function getSitemapParts() {
  "use cache";
  cacheLife("hours");
  cacheTag("offers");
  return db
    .selectDistinct({ id: s.parts.id })
    .from(s.parts)
    .innerJoin(s.offers, eq(s.offers.partId, s.parts.id))
    .innerJoin(s.sellers, eq(s.offers.sellerId, s.sellers.id))
    .where(and(eq(s.offers.active, true), eq(s.sellers.demo, false)))
    .orderBy(asc(s.parts.id))
    .limit(24_000); // har qism uz + ru = 2 manzil; bitta sitemap fayli 50 000 manzildan oshmasin
}

// ── Qism sahifasi ────────────────────────────────────────

/** Oldindan prerender qilinadigan qismlar (generateStaticParams). Qolganlari birinchi ochilganda keshlanadi. */
export async function getPrerenderPartIds(limit = 500) {
  "use cache";
  cacheLife("hours");
  const rows = await db.select({ id: s.parts.id }).from(s.parts).orderBy(asc(s.parts.id)).limit(limit);
  return rows.map((r) => r.id);
}

export async function getPart(id: number) {
  "use cache";
  cacheLife("hours");
  const [row] = await db
    .select({
      id: s.parts.id,
      partNumber: s.parts.partNumber,
      nameUz: s.parts.nameUz,
      nameRu: s.parts.nameRu,
      specs: s.parts.specs,
      brand: s.brands.name,
      brandCountry: s.brands.country,
      isOem: s.brands.isOem,
      catUz: s.categories.nameUz,
      catRu: s.categories.nameRu,
    })
    .from(s.parts)
    .innerJoin(s.brands, eq(s.parts.brandId, s.brands.id))
    .innerJoin(s.categories, eq(s.parts.categoryId, s.categories.id))
    .where(eq(s.parts.id, id));
  return (row as typeof row | undefined) ?? null;
}

/** Qism qaysi mashinalarga mos */
export async function getPartFitments(partId: number) {
  "use cache";
  cacheLife("hours");
  cacheTag("offers");
  return db
    .select({
      modId: s.modifications.id,
      model: s.models.name,
      from: s.generations.yearFrom,
      to: s.generations.yearTo,
      engine: s.modifications.engine,
      fuel: s.modifications.fuel,
      tr: s.modifications.transmission,
      position: s.partFitments.position,
      verified: s.partFitments.verified,
      source: s.partFitments.source,
    })
    .from(s.partFitments)
    .innerJoin(s.modifications, eq(s.partFitments.modificationId, s.modifications.id))
    .innerJoin(s.generations, eq(s.modifications.generationId, s.generations.id))
    .innerJoin(s.models, eq(s.generations.modelId, s.models.id))
    .where(eq(s.partFitments.partId, partId))
    .orderBy(asc(s.models.name), asc(s.modifications.id));
}

/** Sotuvchilar takliflari: TOP birinchi, keyin narx bo'yicha */
export async function getOffers(partId: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag("offers");
  const isTop = sql<boolean>`exists (select 1 from "promotions" pr where pr."offer_id" = "offers"."id" and now() between pr."starts_at" and pr."ends_at")`;
  return db
    .select({
      id: s.offers.id,
      price: s.offers.price,
      stock: s.offers.stock,
      condition: s.offers.condition,
      deliveryDays: s.offers.deliveryDays,
      seller: s.sellers.shopName,
      address: s.sellers.address,
      rating: s.sellers.rating,
      verifiedSeller: s.sellers.verified,
      delivers: s.sellers.delivers,
      demo: s.sellers.demo,
      isTop,
    })
    .from(s.offers)
    .innerJoin(s.sellers, eq(s.offers.sellerId, s.sellers.id))
    .where(and(eq(s.offers.partId, partId), eq(s.offers.active, true)))
    .orderBy(desc(isTop), desc(sql`${s.offers.stock} > 0`), asc(s.offers.price));
}

/** Analoglar (boshqa brendlar) + eng arzon narx */
export async function getAnalogs(partId: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag("offers");
  return db
    .select({
      id: s.parts.id,
      partNumber: s.parts.partNumber,
      brand: s.brands.name,
      isOem: s.brands.isOem,
      minPrice: sql<number | null>`min(${s.offers.price}) filter (where ${s.offers.active} and ${s.offers.stock} > 0)`.mapWith((v) => (v === null ? null : Number(v))),
    })
    .from(s.partCrossrefs)
    .innerJoin(s.parts, eq(s.partCrossrefs.analogPartId, s.parts.id))
    .innerJoin(s.brands, eq(s.parts.brandId, s.brands.id))
    .leftJoin(s.offers, eq(s.offers.partId, s.parts.id))
    .where(eq(s.partCrossrefs.partId, partId))
    .groupBy(s.parts.id, s.brands.id)
    .orderBy(desc(s.brands.isOem), asc(sql`min(${s.offers.price})`));
}

/** Berilgan qismlardan qaysilari modifikatsiyaga mos (verified bilan) */
export async function getFitMap(partIds: number[], modificationId: number) {
  return new Map(await getFitList(partIds, modificationId));
}

async function getFitList(partIds: number[], modificationId: number): Promise<[number, boolean][]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("offers");
  if (partIds.length === 0) return [];
  const rows = await db
    .select({ partId: s.partFitments.partId, verified: s.partFitments.verified })
    .from(s.partFitments)
    .where(and(inArray(s.partFitments.partId, partIds), eq(s.partFitments.modificationId, modificationId)));
  return rows.map((r) => [r.partId, r.verified]);
}

// ── Qidiruv ──────────────────────────────────────────────

// Xalq orasidagi yozilishlar → katalogdagi so'z
const SYNONYMS: [RegExp, string][] = [
  [/\bk[ao]l[ao][dt]k[ai]?\b/g, "kolodka"],
  [/\bfilter\b/g, "filtr"],
  [/\bs[vw]e[cč]h?a\b/g, "svecha"],
  [/\bamortizat[oa]r\b/g, "amortizator"],
  [/\bakumulyator|akkumulyator|akkumlyator\b/g, "akkumulyator"],
  [/\bremin\b/g, "remen"],
  [/\bmasl[oa]?\b/g, "moy"],
];

export function normalizeQuery(q: string) {
  let n = q.toLowerCase().replace(/[‘’ʻʼ`]/g, "'").replace(/\s+/g, " ").trim();
  for (const [re, to] of SYNONYMS) n = n.replace(re, to);
  return n;
}

export async function searchParts(rawQuery: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("offers");
  const q = normalizeQuery(rawQuery);
  if (q.length < 2) return [];
  const score = sql<number>`greatest(
    word_similarity(${q}, lower(${s.parts.nameUz})),
    word_similarity(${q}, lower(${s.parts.nameRu})),
    word_similarity(${q}, lower(${s.categories.nameUz})),
    word_similarity(${q}, lower(${s.categories.nameRu})),
    similarity(${q}, lower(${s.parts.partNumber})),
    case when lower(${s.brands.name}) = ${q} then 1 else 0 end
  )`;
  return db
    .select({
      id: s.parts.id,
      partNumber: s.parts.partNumber,
      nameUz: s.parts.nameUz,
      nameRu: s.parts.nameRu,
      brand: s.brands.name,
      isOem: s.brands.isOem,
      score: score.mapWith(Number),
      minPrice: sql<number | null>`min(${s.offers.price}) filter (where ${s.offers.active} and ${s.offers.stock} > 0)`.mapWith((v) => (v === null ? null : Number(v))),
      sellers: sql<number>`count(distinct ${s.offers.sellerId}) filter (where ${s.offers.active} and ${s.offers.stock} > 0)`.mapWith(Number),
    })
    .from(s.parts)
    .innerJoin(s.brands, eq(s.parts.brandId, s.brands.id))
    .innerJoin(s.categories, eq(s.parts.categoryId, s.categories.id))
    .leftJoin(s.offers, eq(s.offers.partId, s.parts.id))
    .where(sql`${score} > 0.45 or lower(${s.parts.partNumber}) like ${"%" + q + "%"}`)
    .groupBy(s.parts.id, s.brands.id, s.categories.id)
    .orderBy(desc(score), desc(s.brands.isOem))
    .limit(60);
}

export type SearchHit = Awaited<ReturnType<typeof searchParts>>[number];

// ── Savat ────────────────────────────────────────────────

/** Savatdagi takliflar (qism, sotuvchi bilan). */
export async function getCartOffers(offerIds: number[]) {
  "use cache";
  cacheLife("minutes");
  cacheTag("offers");
  if (offerIds.length === 0) return [];
  return db
    .select({
      offerId: s.offers.id,
      price: s.offers.price,
      stock: s.offers.stock,
      active: s.offers.active,
      condition: s.offers.condition,
      partId: s.parts.id,
      nameUz: s.parts.nameUz,
      nameRu: s.parts.nameRu,
      partNumber: s.parts.partNumber,
      brand: s.brands.name,
      sellerId: s.sellers.id,
      seller: s.sellers.shopName,
      address: s.sellers.address,
      delivers: s.sellers.delivers,
    })
    .from(s.offers)
    .innerJoin(s.parts, eq(s.offers.partId, s.parts.id))
    .innerJoin(s.brands, eq(s.parts.brandId, s.brands.id))
    .innerJoin(s.sellers, eq(s.offers.sellerId, s.sellers.id))
    .where(inArray(s.offers.id, offerIds))
    .orderBy(asc(s.sellers.id), asc(s.offers.id));
}

export type CartOffer = Awaited<ReturnType<typeof getCartOffers>>[number];
