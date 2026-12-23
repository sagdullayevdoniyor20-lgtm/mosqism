import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BadgeCheck, Car, CircleCheck, CircleHelp, CircleX, MapPin, Star, Truck } from "lucide-react";
import { getDictionary, hasLocale, type Dictionary, type Locale } from "@/i18n";
import { getAnalogs, getModification, getOffers, getPart, getPartFitments, getPrerenderPartIds } from "@/lib/queries";
import { getGarageModId } from "@/lib/garage";
import { carLabel, fmtPrice } from "@/lib/format";
import { Price } from "@/components/part-card";
import { AddToCart } from "@/components/add-to-cart";
import { cn } from "@/lib/utils";
import { langAlternates } from "@/lib/seo";

type Props = PageProps<"/[lang]/qism/[id]">;
type Fitment = Awaited<ReturnType<typeof getPartFitments>>[number];

// Qism sahifalari build paytida prerender qilinadi; garajga bog'liq qismlar (cookie) — alohida Suspense'da
export async function generateStaticParams() {
  return (await getPrerenderPartIds()).map((id) => ({ id: String(id) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, id } = await params;
  if (!hasLocale(lang)) return {};
  const part = /^\d+$/.test(id) ? await getPart(Number(id)) : null;
  if (!part) return {};
  const name = lang === "ru" ? part.nameRu : part.nameUz;
  const description =
    lang === "ru"
      ? `${name} ${part.brand}, номер ${part.partNumber}: совместимые автомобили, аналоги и цены продавцов на Mosqism.`
      : `${name} ${part.brand}, raqami ${part.partNumber}: qaysi mashinalarga mos, analoglari va sotuvchilar narxlari — Mosqism.`;
  return { title: `${name} ${part.brand} ${part.partNumber} — Mosqism`, description, alternates: langAlternates(lang, `/qism/${id}`) };
}

// params Suspense'dan tashqarida: ro'yxatdagi qismlar to'liq tayyor HTML bo'lib keladi (skelet almashinuvisiz, CLS yo'q),
// ro'yxatda yo'qlari birinchi so'rovda render qilinib keshlanadi.
export default async function PartPage({ params }: Props) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !/^\d+$/.test(id)) notFound();
  const partId = Number(id);
  const [t, part, fitments, offers, analogs] = await Promise.all([
    getDictionary(lang),
    getPart(partId),
    getPartFitments(partId),
    getOffers(partId),
    getAnalogs(partId),
  ]);
  if (!part) notFound();
  const name = lang === "ru" ? part.nameRu : part.nameUz;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      <nav className="text-sm text-muted-foreground">
        <Link href={`/${lang}`} className="hover:text-primary">Mosqism</Link>
        <span className="mx-2">/</span>
        {lang === "ru" ? part.catRu : part.catUz}
      </nav>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">
              {part.isOem ? t.results.original : t.results.analog}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{name}</h1>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">{t.part.brand}</dt>
            <dd className="font-medium">{part.brand}{part.brandCountry ? ` · ${part.brandCountry}` : ""}</dd>
            <dt className="text-muted-foreground">{t.part.partNumber}</dt>
            <dd className="font-mono">{part.partNumber}</dd>
            {Object.entries(part.specs ?? {}).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>

          {/* Fallback = garajsiz holat: yangi mehmon uchun hech narsa almashmaydi (LCP darhol) */}
          <Suspense fallback={<FitBanner lang={lang} t={t} garage={null} myFit={undefined} />}>
            <GarageFit lang={lang} t={t} fitments={fitments} />
          </Suspense>

          <h2 className="mt-8 text-lg font-bold">{t.part.offers}</h2>
          {offers.length === 0 ? (
            <p className="mt-2 text-muted-foreground">{t.part.noOffers}</p>
          ) : (
            <ul className="mt-3 divide-y rounded-xl border">
              {offers.map((o) => (
                <li key={o.id} className={cn("grid gap-3 p-4 sm:grid-cols-[1fr_auto] sm:items-center", o.isTop && "bg-accent/50")}>
                  <div>
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {o.seller}
                      {o.verifiedSeller && <BadgeCheck className="size-4 text-primary" aria-label={t.part.verifiedSeller} />}
                      {o.isTop && <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">{t.part.top}</span>}
                      {o.demo && <span className="rounded border border-dashed px-1.5 py-0.5 text-[10px] font-bold uppercase text-muted-foreground">{t.part.demoBadge}</span>}
                      {o.rating && (
                        <span className="inline-flex items-center gap-0.5 text-xs font-normal text-muted-foreground">
                          <Star className="size-3 fill-amber-400 text-amber-400" aria-hidden /> {o.rating}
                        </span>
                      )}
                    </p>
                    <p className="mt-1 flex items-start gap-1 text-xs text-muted-foreground">
                      <MapPin className="mt-0.5 size-3 shrink-0" aria-hidden /> {o.address}
                    </p>
                    <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                      <span className={cn("font-medium", o.condition !== "yangi" && "text-amber-700")}>{t.part.conditions[o.condition]}</span>
                      <span className={o.stock > 0 ? "text-success" : "text-muted-foreground"}>
                        {o.stock > 0 ? `${o.stock} ${t.part.inStock}` : t.part.outOfStock}
                      </span>
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        <Truck className="size-3" aria-hidden />
                        {o.delivers ? `${t.part.delivery}${o.deliveryDays ? ` · ${o.deliveryDays} ${t.part.days}` : ""}` : t.part.pickup}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-2">
                    <p className={cn("text-xl font-bold", o.stock === 0 && "text-muted-foreground line-through")}>
                      {fmtPrice(o.price)} {t.units.sum}
                    </p>
                    {o.demo ? (
                      <span className="text-xs font-medium text-muted-foreground">{t.part.demoNote}</span>
                    ) : (
                      <AddToCart offerId={o.id} disabled={o.stock === 0} lang={lang} labels={t.cart} />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="space-y-6">
          <section className="rounded-xl border p-4">
            <h2 className="font-bold">{t.part.analogs}</h2>
            <ul className="mt-2 divide-y">
              {analogs.map((a) => (
                <li key={a.id}>
                  <Link href={`/${lang}/qism/${a.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-primary">
                    <span>
                      <span className="font-medium">{a.brand}</span>
                      <span className="ml-2 text-xs text-muted-foreground">{a.isOem ? t.results.original : t.results.analog}</span>
                      <span className="block font-mono text-xs text-muted-foreground">{a.partNumber}</span>
                    </span>
                    {a.minPrice ? <Price value={a.minPrice} lang={lang} t={t} className="text-sm" /> : <span className="text-xs text-muted-foreground">—</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border p-4">
            <h2 className="font-bold">{t.part.fitsVehicles}</h2>
            <Suspense fallback={<FitmentList t={t} fitments={fitments} garageId={null} />}>
              <GarageFitmentList t={t} fitments={fitments} />
            </Suspense>
          </section>
        </aside>
      </div>
    </div>
  );
}

function FitmentList({ t, fitments, garageId }: { t: Dictionary; fitments: Fitment[]; garageId: number | null }) {
  return (
    <ul className="mt-2 space-y-2 text-sm">
      {fitments.map((f) => (
        <li key={f.modId} className={cn("flex items-start gap-2", garageId === f.modId && "font-semibold text-primary")}>
          {f.verified ? (
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-label={t.part.verified} />
          ) : (
            <CircleHelp className="mt-0.5 size-4 shrink-0 text-amber-600" aria-label={t.part.unverified} />
          )}
          <span>
            Chevrolet {carLabel(f, t.units.now)} · {t.fuel[f.fuel]}
            {f.position && <span className="text-muted-foreground"> · {t.part.positions[f.position]}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Garajdagi mashina ro'yxatda ajratib ko'rsatiladi (cookie — so'rov vaqtida) */
async function GarageFitmentList({ t, fitments }: { t: Dictionary; fitments: Fitment[] }) {
  return <FitmentList t={t} fitments={fitments} garageId={await getGarageModId()} />;
}

async function GarageFit({ lang, t, fitments }: { lang: Locale; t: Dictionary; fitments: Fitment[] }) {
  const garageId = await getGarageModId();
  const garage = garageId ? await getModification(garageId) : null;
  const myFit = garage ? fitments.find((f) => f.modId === garage.id) : undefined;
  return <FitBanner lang={lang} t={t} garage={garage} myFit={myFit} />;
}

function FitBanner({
  lang,
  t,
  garage,
  myFit,
}: {
  lang: Locale;
  t: Dictionary;
  garage: Awaited<ReturnType<typeof getModification>>;
  myFit: { verified: boolean } | undefined;
}) {
  if (!garage)
    return (
      <Link href={`/${lang}`} className="mt-5 flex items-center gap-2 rounded-xl border border-dashed p-4 text-sm hover:border-primary">
        <Car className="size-5 text-primary" aria-hidden /> {t.part.chooseCar}
      </Link>
    );
  const car = carLabel(garage, t.units.now);
  if (myFit?.verified)
    return (
      <p className="mt-5 flex items-center gap-2 rounded-xl bg-success-soft p-4 font-semibold text-success">
        <CircleCheck className="size-5 shrink-0" aria-hidden /> {car} — {t.part.fitsYour}
      </p>
    );
  if (myFit)
    return (
      <p className="mt-5 flex items-center gap-2 rounded-xl bg-amber-100 p-4 font-semibold text-amber-700">
        <CircleHelp className="size-5 shrink-0" aria-hidden /> {car} — {t.part.fitsYourUnverified}
      </p>
    );
  return (
    <div className="mt-5 rounded-xl bg-red-50 p-4">
      <p className="flex items-center gap-2 font-semibold text-red-600">
        <CircleX className="size-5 shrink-0" aria-hidden /> {car} — {t.part.notFitsYour}
      </p>
      <Link href={`/${lang}?mod=${garage.id}`} className="mt-2 inline-block text-sm font-medium text-primary hover:underline">
        {t.part.seeFitting} →
      </Link>
    </div>
  );
}
