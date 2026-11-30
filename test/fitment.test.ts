import { describe, expect, it } from "vitest";
import { and, eq, gt, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { getFitMap, getFittingParts, normalizeQuery, searchParts } from "@/lib/queries";

async function modOf(modelSlug: string) {
  const [row] = await db
    .select({ id: s.modifications.id })
    .from(s.modifications)
    .innerJoin(s.generations, eq(s.modifications.generationId, s.generations.id))
    .innerJoin(s.models, eq(s.generations.modelId, s.models.id))
    .where(eq(s.models.slug, modelSlug))
    .limit(1);
  return row.id;
}

async function fittingIds(modId: number) {
  const rows = await db.select({ partId: s.partFitments.partId }).from(s.partFitments).where(eq(s.partFitments.modificationId, modId));
  return new Set(rows.map((r) => r.partId));
}

describe("getFittingParts — asosiy moslik so'rovi", () => {
  it("faqat tanlangan modifikatsiyaga mos qismlarni qaytaradi (har biri bir marta)", async () => {
    const mod = await modOf("cobalt");
    const parts = await getFittingParts(mod);
    const expected = await fittingIds(mod);

    expect(parts.length).toBeGreaterThan(0);
    expect(new Set(parts.map((p) => p.id))).toEqual(expected);
    expect(parts.length).toBe(expected.size); // offers join'i dublikat bermasligi kerak
  });

  it("boshqa mashina uchun boshqa ro'yxat: Damas'ga mos bo'lmagan qism chiqmaydi", async () => {
    const cobalt = await getFittingParts(await modOf("cobalt"));
    const damasMod = await modOf("damas");
    const damas = await getFittingParts(damasMod);
    const damasFits = await fittingIds(damasMod);

    const onlyCobalt = cobalt.filter((p) => !damasFits.has(p.id));
    expect(onlyCobalt.length).toBeGreaterThan(0);
    for (const p of onlyCobalt) expect(damas.find((d) => d.id === p.id)).toBeUndefined();
  });

  it("eng arzon narx faqat faol va qoldig'i bor takliflardan hisoblanadi", async () => {
    const mod = await modOf("nexia-3");
    const before = await getFittingParts(mod);
    const part = before.find((p) => p.sellers >= 2)!;
    expect(part).toBeDefined();

    const live = await db
      .select({ id: s.offers.id, price: s.offers.price })
      .from(s.offers)
      .where(and(eq(s.offers.partId, part.id), eq(s.offers.active, true), gt(s.offers.stock, 0)))
      .orderBy(s.offers.price);
    expect(part.minPrice).toBe(live[0].price);

    // Eng arzon taklif yashirilsa — keyingisi chiqadi; qoldiq 0 bo'lsa ham hisobga olinmaydi
    await db.update(s.offers).set({ active: false }).where(eq(s.offers.id, live[0].id));
    await db.update(s.offers).set({ stock: 0 }).where(eq(s.offers.id, live[1].id));
    const after = (await getFittingParts(mod)).find((p) => p.id === part.id)!;
    expect(after.sellers).toBe(part.sellers - 2);
    expect(after.minPrice).toBe(live[2]?.price ?? null);
  });

  it("getFitMap: qism mosmi va tasdiqlanganmi", async () => {
    const mod = await modOf("spark");
    const fits = await db
      .select({ partId: s.partFitments.partId, verified: s.partFitments.verified })
      .from(s.partFitments)
      .where(eq(s.partFitments.modificationId, mod))
      .limit(3);
    const [notFitting] = await db
      .select({ id: s.parts.id })
      .from(s.parts)
      .where(sql`${s.parts.id} not in (select part_id from part_fitments where modification_id = ${mod})`)
      .limit(1);

    const map = await getFitMap([...fits.map((f) => f.partId), notFitting.id], mod);
    for (const f of fits) expect(map.get(f.partId)).toBe(f.verified);
    expect(map.has(notFitting.id)).toBe(false);
    expect(await getFitMap([], mod)).toEqual(new Map());
  });
});

describe("qidiruv", () => {
  it("xalq yozilishlarini katalog so'ziga o'giradi", () => {
    expect(normalizeQuery("Kalodka  Cobalt")).toBe("kolodka cobalt");
    expect(normalizeQuery("kolotka")).toBe("kolodka");
    expect(normalizeQuery("masla filter")).toBe("moy filtr");
    expect(normalizeQuery("sveca")).toBe("svecha");
    expect(normalizeQuery("O‘rindiq")).toBe("o'rindiq");
  });

  it("imlo xatosi bilan ham topadi: 'kalodka' → tormoz kolodkalari", async () => {
    const hits = await searchParts("kalodka");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].nameUz.toLowerCase()).toContain("kolodka");
  });

  it("qism raqami bo'yicha topadi", async () => {
    const [p] = await db.select({ id: s.parts.id, partNumber: s.parts.partNumber }).from(s.parts).limit(1);
    const hits = await searchParts(p.partNumber.toLowerCase());
    expect(hits.map((h) => h.id)).toContain(p.id);
  });

  it("juda qisqa so'rovga bo'sh natija", async () => {
    expect(await searchParts("a")).toEqual([]);
  });
});
