import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Eye, EyeOff, Rocket } from "lucide-react";
import { getDictionary, hasLocale, type Dictionary, type Locale } from "@/i18n";
import { getSellerOffers } from "@/lib/seller";
import { promoteOffer, toggleOffer } from "@/app/actions/seller";
import { SellerShell } from "@/components/seller-shell";
import { OfferEditor } from "@/components/offer-editor";
import { cn } from "@/lib/utils";

type Props = PageProps<"/[lang]/sotuvchi/takliflar">;

export const metadata: Metadata = { title: "Takliflar — Mosqism", robots: { index: false } };

export default async function SellerOffersPage({ params }: Props) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/40" />}>
        <SellerShell lang={lang} t={t} tab="offers">
          {({ seller }) => <Offers lang={lang} t={t} sellerId={seller.id} />}
        </SellerShell>
      </Suspense>
    </div>
  );
}

async function Offers({ lang, t, sellerId }: { lang: Locale; t: Dictionary; sellerId: number }) {
  const offers = await getSellerOffers(sellerId);
  const T = t.seller.offers;
  const date = new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "uz-UZ", { dateStyle: "medium" });
  if (offers.length === 0) return <p className="text-muted-foreground">{T.empty}</p>;

  return (
    <>
      <p className="mb-3 text-xs text-muted-foreground">{T.topNote}</p>
      <ul className="divide-y rounded-xl border">
        {offers.map((o) => (
          <li key={o.id} className={cn("grid gap-3 p-4 lg:grid-cols-[1fr_auto_auto] lg:items-center", !o.active && "bg-muted/40")}>
            <div>
              <Link href={`/${lang}/qism/${o.partId}`} className="font-semibold hover:text-primary">
                {lang === "ru" ? o.nameRu : o.nameUz}
              </Link>
              <p className="text-xs text-muted-foreground">
                {o.brand} · <span className="font-mono">{o.partNumber}</span> · {t.part.conditions[o.condition]}
                {!o.active && <span className="ml-2 font-semibold">· {T.hidden}</span>}
                {o.stock === 0 && o.active && <span className="ml-2 font-semibold text-red-600">· {t.part.outOfStock}</span>}
              </p>
            </div>
            <OfferEditor offerId={o.id} price={o.price} stock={o.stock} labels={T} />
            <div className="flex items-center gap-2">
              <form action={toggleOffer}>
                <input type="hidden" name="offerId" value={o.id} />
                <button className="inline-flex h-9 items-center gap-1 rounded-md border px-3 text-sm hover:border-primary" title={o.active ? T.hide : T.show}>
                  {o.active ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                  <span className="sr-only sm:not-sr-only">{o.active ? T.hide : T.show}</span>
                </button>
              </form>
              {o.topUntil ? (
                <span className="rounded bg-primary px-2 py-1 text-xs font-bold text-primary-foreground">
                  {T.topUntil.replace("{d}", date.format(o.topUntil))}
                </span>
              ) : (
                <form action={promoteOffer}>
                  <input type="hidden" name="offerId" value={o.id} />
                  <button
                    disabled={!o.active || o.stock === 0}
                    className="inline-flex h-9 items-center gap-1 rounded-md border border-primary/40 px-3 text-sm font-medium text-primary hover:bg-accent disabled:opacity-40"
                  >
                    <Rocket className="size-4" aria-hidden /> {T.top}
                  </button>
                </form>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
