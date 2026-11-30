import "server-only";
import { asc, desc, eq, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema as s } from "@/db";

export async function getAdminSellers() {
  "use cache";
  cacheLife("minutes");
  cacheTag("admin");
  return db
    .select({
      id: s.sellers.id,
      shopName: s.sellers.shopName,
      address: s.sellers.address,
      verified: s.sellers.verified,
      // Join'siz so'rovda Drizzle ustunlarni jadval nomisiz yozadi — subquery'da nomlarni aniq beramiz
      offers: sql<number>`(select count(*) from "offers" o where o."seller_id" = "sellers"."id")`.mapWith(Number),
    })
    .from(s.sellers)
    .orderBy(asc(s.sellers.verified), asc(s.sellers.id));
}

export async function getUnverifiedFitments() {
  "use cache";
  cacheLife("minutes");
  cacheTag("admin");
  return db
    .select({
      partId: s.parts.id,
      modId: s.modifications.id,
      nameUz: s.parts.nameUz,
      nameRu: s.parts.nameRu,
      partNumber: s.parts.partNumber,
      brand: s.brands.name,
      model: s.models.name,
      from: s.generations.yearFrom,
      to: s.generations.yearTo,
      engine: s.modifications.engine,
      tr: s.modifications.transmission,
      source: s.partFitments.source,
    })
    .from(s.partFitments)
    .innerJoin(s.parts, eq(s.partFitments.partId, s.parts.id))
    .innerJoin(s.brands, eq(s.parts.brandId, s.brands.id))
    .innerJoin(s.modifications, eq(s.partFitments.modificationId, s.modifications.id))
    .innerJoin(s.generations, eq(s.modifications.generationId, s.generations.id))
    .innerJoin(s.models, eq(s.generations.modelId, s.models.id))
    .where(eq(s.partFitments.verified, false))
    .orderBy(asc(s.parts.id), asc(s.modifications.id))
    .limit(60);
}

export async function getUnmatchedImports() {
  "use cache";
  cacheLife("minutes");
  cacheTag("admin");
  const rows = await db
    .select({ id: s.importRows.id, raw: s.importRows.raw, seller: s.sellers.shopName, createdAt: s.importRows.createdAt })
    .from(s.importRows)
    .innerJoin(s.sellers, eq(s.importRows.sellerId, s.sellers.id))
    .where(eq(s.importRows.status, "boglanmadi"))
    .orderBy(desc(s.importRows.id))
    .limit(60);
  return rows.map((r) => ({ ...r, raw: r.raw as { partNumber: string; price: number; stock: number; condition: string } }));
}
