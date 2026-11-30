import { Suspense } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { CircleCheck, CircleHelp, Store } from "lucide-react";
import { getDictionary, hasLocale, type Dictionary, type Locale } from "@/i18n";
import { getFittingParts, getModification, getVehicleTree, type FittingPart } from "@/lib/queries";
import { VehiclePicker } from "@/components/vehicle-picker";

const fmt = (n: number) => new Intl.NumberFormat("uz-UZ").format(n).replace(/,/g, " ");

export default async function Home({ params, searchParams }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);

  return (
    <section className="border-b bg-accent/60">
      <div className="mx-auto max-w-6xl px-4 pt-10 sm:pt-14">
        <h1 className="max-w-2xl text-3xl font-extrabold tracking-tight sm:text-5xl">{t.hero.title}</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground sm:text-lg">{t.hero.subtitle}</p>
      </div>
      <Suspense fallback={<PickerSkeleton />}>
        <Garage lang={lang} t={t} searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

function PickerSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:pb-10">
      <div className="h-[132px] animate-pulse rounded-2xl border bg-card" />
    </div>
  );
}

/** Dinamik qism: ?mod= yoki "garage" cookie'dan tanlangan mashina */
async function Garage({
  lang,
  t,
  searchParams,
}: {
  lang: Locale;
  t: Dictionary;
  searchParams: PageProps<"/[lang]">["searchParams"];
}) {
  const sp = await searchParams;
  const fromQuery = Number(typeof sp.mod === "string" ? sp.mod : NaN);
  const fromCookie = Number((await cookies()).get("garage")?.value ?? NaN);
  const modId = Number.isInteger(fromQuery) ? fromQuery : Number.isInteger(fromCookie) ? fromCookie : null;

  const [vehicles, mod] = await Promise.all([
    getVehicleTree(t.fuel, t.units.now),
    modId ? getModification(modId) : Promise.resolve(null),
  ]);
  const parts = mod ? await getFittingParts(mod.id) : [];

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:pb-10">
        <VehiclePicker
          key={mod?.id ?? "none"}
          lang={lang}
          vehicles={vehicles}
          labels={t.picker}
          initialModelId={mod?.modelId}
          initialModId={mod?.id}
        />
      </div>
      {mod && (
        <div className="bg-background">
          <Results lang={lang} t={t} mod={mod} parts={parts} />
        </div>
      )}
    </>
  );
}

function Results({
  lang,
  t,
  mod,
  parts,
}: {
  lang: Locale;
  t: Dictionary;
  mod: NonNullable<Awaited<ReturnType<typeof getModification>>>;
  parts: FittingPart[];
}) {
  const car = `${mod.make} ${mod.model} ${mod.from}–${mod.to ?? t.units.now} · ${mod.engine} ${mod.tr}`;
  const groups = Map.groupBy(parts, (p) => (lang === "ru" ? p.catRu : p.catUz));

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <h2 className="text-xl font-bold sm:text-2xl">
        {car} <span className="font-normal text-muted-foreground">{t.results.for}</span>
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {parts.length} {t.results.count}
      </p>

      {parts.length === 0 && <p className="mt-8 text-muted-foreground">{t.results.empty}</p>}

      {[...groups].map(([cat, items]) => (
        <div key={cat} className="mt-8">
          <h3 className="mb-3 text-lg font-semibold">{cat}</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((p) => (
              <PartCard key={p.id} p={p} lang={lang} t={t} />
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

function PartCard({ p, lang, t }: { p: FittingPart; lang: Locale; t: Dictionary }) {
  return (
    <article className="flex flex-col rounded-xl border bg-card p-4 transition hover:border-primary/50 hover:shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        {p.verified ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success">
            <CircleCheck className="size-3.5" aria-hidden /> {t.results.fits} · {t.results.verified}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
            <CircleHelp className="size-3.5" aria-hidden /> {t.results.fits} · {t.results.sellerInfo}
          </span>
        )}
        <span className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">
          {p.isOem ? t.results.original : t.results.analog}
        </span>
      </div>
      <p className="mt-3 font-semibold leading-snug">{lang === "ru" ? p.nameRu : p.nameUz}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">
        {p.brand} · <span className="font-mono text-xs">{p.partNumber}</span>
      </p>
      <div className="mt-auto flex items-end justify-between pt-4">
        {p.minPrice ? (
          <p className="text-lg font-bold">
            {lang === "ru" && <span className="mr-1 text-xs font-normal text-muted-foreground">{t.results.from}</span>}
            {fmt(p.minPrice)} {t.units.sum}
            {lang === "uz" && <span className="ml-1 text-xs font-normal text-muted-foreground">{t.results.from}</span>}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">{t.results.noOffers}</p>
        )}
        {p.sellers > 0 && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Store className="size-3.5" aria-hidden /> {p.sellers} {t.results.sellers}
          </span>
        )}
      </div>
    </article>
  );
}
