import "server-only";
import { asc, isNotNull } from "drizzle-orm";
import { cacheLife } from "next/cache";
import { db, schema as s } from "@/db";

/** E'lon formasi uchun: modellar va (ichki) kategoriyalar. */
export async function getListingOptions() {
  "use cache";
  cacheLife("hours");
  const [models, categories] = await Promise.all([
    db.select({ id: s.models.id, name: s.models.name }).from(s.models).orderBy(asc(s.models.name)),
    db
      .select({ id: s.categories.id, nameUz: s.categories.nameUz, nameRu: s.categories.nameRu })
      .from(s.categories)
      .where(isNotNull(s.categories.parentId))
      .orderBy(asc(s.categories.id)),
  ]);
  return { models, categories };
}
export type ListingOptions = Awaited<ReturnType<typeof getListingOptions>>;
