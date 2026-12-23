import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/bot/api";

/** /robots.txt — shaxsiy va xizmat sahifalari qidiruvga kirmaydi; sitemap manzili ko'rsatiladi. */
export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  const priv = ["savat", "buyurtmalar", "kirish", "tolov", "sotuvchi", "admin", "qidiruv"];
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", ...priv.map((p) => `/*/${p}`)],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
