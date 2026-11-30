import "server-only";
import { asc, desc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { cacheLife } from "next/cache";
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
  return row ?? null;
}

/** ⭐ Asosiy so'rov: tanlangan modifikatsiyaga mos qismlar + eng arzon narx */
export async function getFittingParts(modificationId: number) {
  "use cache";
  cacheLife("minutes");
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
    .groupBy(s.parts.id, s.brands.id, s.categories.id, pc.slug, s.partFitments.partId, s.partFitments.modificationId)
    .orderBy(asc(s.categories.id), asc(s.parts.nameUz), desc(s.brands.isOem), asc(sql`min(${s.offers.price})`));
}

export type FittingPart = Awaited<ReturnType<typeof getFittingParts>>[number];
