import type { Metadata } from "next";
import type { Locale } from "@/i18n";

/**
 * Sahifaning kanonik manzili va til muqobillari (hreflang).
 * path — tilsiz yo'l: "" (bosh sahifa), "/elon-berish", "/qism/12".
 * Nisbiy manzillar layout'dagi metadataBase bilan to'liq manzilga aylanadi.
 */
export function langAlternates(lang: Locale, path: string): Metadata["alternates"] {
  return {
    canonical: `/${lang}${path}`,
    languages: { uz: `/uz${path}`, ru: `/ru${path}`, "x-default": `/uz${path}` },
  };
}
