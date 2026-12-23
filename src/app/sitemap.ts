import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/bot/api";
import { getSitemapParts } from "@/lib/queries";

/**
 * /sitemap.xml — Google Search Console'ga yuboriladi.
 * Faqat ochiq sahifalar: bosh sahifa, e'lon berish va haqiqiy taklifi bor qismlar (uz + ru, hreflang bilan).
 * Savat, buyurtmalar, kirish, qidiruv, kabinetlar — kirmaydi (ular noindex).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const both = (path: string, priority: number): MetadataRoute.Sitemap => {
    const languages = { uz: `${base}/uz${path}`, ru: `${base}/ru${path}` };
    return [
      { url: languages.uz, alternates: { languages }, priority },
      { url: languages.ru, alternates: { languages }, priority },
    ];
  };

  const parts = await getSitemapParts();
  return [...both("", 1), ...both("/elon-berish", 0.5), ...parts.flatMap((p) => both(`/qism/${p.id}`, 0.8))];
}
