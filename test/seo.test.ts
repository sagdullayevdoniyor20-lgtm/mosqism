import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { langAlternates } from "@/lib/seo";

// test/db.ts demo do'konlarni oddiy qilib qo'yadi — bu yerda haqiqiy holatga qaytaramiz (seed = namuna)
beforeAll(async () => {
  await db.update(s.sellers).set({ demo: true });
});
beforeEach(() => vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://mosqism.vercel.app"));
afterEach(() => vi.unstubAllEnvs());

describe("sitemap.xml", () => {
  it("demo seed: faqat bosh sahifa va e'lon berish (namuna e'lonlar kirmaydi), uz + ru", async () => {
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls).toEqual([
      "https://mosqism.vercel.app/uz",
      "https://mosqism.vercel.app/ru",
      "https://mosqism.vercel.app/uz/elon-berish",
      "https://mosqism.vercel.app/ru/elon-berish",
      "https://mosqism.vercel.app/uz/maxfiylik",
      "https://mosqism.vercel.app/ru/maxfiylik",
    ]);
  });

  it("haqiqiy do'konning faol taklifi bor qism kiradi, hreflang bilan; yashirilgani kirmaydi", async () => {
    const [part] = await db.select({ id: s.parts.id }).from(s.parts).limit(1);
    const [hiddenPart] = await db.select({ id: s.parts.id }).from(s.parts).where(eq(s.parts.id, part.id + 1));
    const [shop] = await db.insert(s.sellers).values({ shopName: "Haqiqiy do'kon", demo: false }).returning({ id: s.sellers.id });
    await db.insert(s.offers).values([
      { partId: part.id, sellerId: shop.id, price: 100000, stock: 3 },
      { partId: hiddenPart.id, sellerId: shop.id, price: 100000, stock: 3, active: false },
    ]);

    const entries = await sitemap();
    const uz = entries.find((e) => e.url === `https://mosqism.vercel.app/uz/qism/${part.id}`);
    expect(uz?.alternates?.languages).toEqual({
      uz: `https://mosqism.vercel.app/uz/qism/${part.id}`,
      ru: `https://mosqism.vercel.app/ru/qism/${part.id}`,
    });
    expect(entries.some((e) => e.url === `https://mosqism.vercel.app/uz/qism/${hiddenPart.id}`)).toBe(false);
    expect(entries).toHaveLength(8); // 6 ta umumiy + 1 qism × 2 til
  });
});

describe("robots.txt va kanonik manzillar", () => {
  it("shaxsiy sahifalar yopiq, sitemap ko'rsatilgan", () => {
    const r = robots();
    expect(r.sitemap).toBe("https://mosqism.vercel.app/sitemap.xml");
    const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rule.disallow).toEqual(expect.arrayContaining(["/api/", "/*/savat", "/*/kirish", "/*/admin", "/*/qidiruv"]));
    expect(rule.allow).toBe("/");
  });

  it("langAlternates: kanonik + uz/ru/x-default", () => {
    expect(langAlternates("ru", "/qism/5")).toEqual({
      canonical: "/ru/qism/5",
      languages: { uz: "/uz/qism/5", ru: "/ru/qism/5", "x-default": "/uz/qism/5" },
    });
  });
});
