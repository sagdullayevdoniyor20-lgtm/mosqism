import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary, hasLocale, type Dictionary, type Locale } from "@/i18n";
import { getFitMap, getModification, searchParts } from "@/lib/queries";
import { getGarageModId } from "@/lib/garage";
import { carLabel } from "@/lib/format";
import { PartCard, type Fit } from "@/components/part-card";

type Props = PageProps<"/[lang]/qidiruv">;

export const metadata: Metadata = { title: "Qidiruv — Mosqism", robots: { index: false } };

export default async function SearchPage({ params, searchParams }: Props) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/40" />}>
        <Results lang={lang} t={t} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ lang, t, searchParams }: { lang: Locale; t: Dictionary; searchParams: Props["searchParams"] }) {
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").slice(0, 80).trim();
  const [hits, modId] = await Promise.all([searchParts(q), getGarageModId()]);
  const [garage, fitMap] = modId
    ? await Promise.all([getModification(modId), getFitMap(hits.map((h) => h.id), modId)])
    : [null, new Map<number, boolean>()];

  const fitOf = (id: number): Fit => (!garage ? null : !fitMap.has(id) ? "no" : fitMap.get(id) ? "verified" : "unverified");
  // Mashinaga mos keladiganlar birinchi, qolgani — moslik darajasi bo'yicha
  const rank = (f: Fit) => (f === "verified" ? 0 : f === "unverified" ? 1 : f === null ? 2 : 3);
  const sorted = [...hits].sort((a, b) => rank(fitOf(a.id)) - rank(fitOf(b.id)));

  return (
    <>
      <h1 className="text-2xl font-bold">
        {t.search.title}: <span className="text-primary">{q || "…"}</span>
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {q.length < 2 ? t.search.short : `${hits.length} ${t.search.found}`}
        {garage && hits.length > 0 && ` · ${t.search.fitsFirst} (${carLabel(garage, t.units.now)})`}
      </p>
      {q.length >= 2 && hits.length === 0 && <p className="mt-8 text-muted-foreground">{t.search.nothing}</p>}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((h) => (
          <PartCard key={h.id} lang={lang} t={t} part={h} fit={fitOf(h.id)} />
        ))}
      </div>
    </>
  );
}
