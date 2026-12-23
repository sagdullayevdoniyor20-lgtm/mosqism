import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale, type Dictionary, type Locale } from "@/i18n";
import { getFittingParts, getModification, getVehicleTree, type FittingPart } from "@/lib/queries";
import { getGarageModId } from "@/lib/garage";
import { carLabel } from "@/lib/format";
import { VehiclePicker } from "@/components/vehicle-picker";
import { PartCard } from "@/components/part-card";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";
import { langAlternates } from "@/lib/seo";

type Props = PageProps<"/[lang]">;

// ?mod=…&cat=… filtrlari — bosh sahifaning nusxasi: kanonik manzil filtrsiz bosh sahifa
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { alternates: langAlternates(lang, "") } : {};
}

export default async function Home({ params, searchParams }: Props) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);

  return (
    <>
      <section className="bg-steel text-white">
        <div className="mx-auto max-w-6xl px-4 pt-10 sm:pt-16">
          <h1 className="max-w-3xl font-heading text-5xl font-bold leading-[0.95] sm:text-7xl lg:text-8xl">
            {t.hero.title}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#C3CAD0] sm:text-lg">{t.hero.subtitle}</p>
        </div>
      </section>
      <Suspense fallback={<PickerSkeleton />}>
        <Garage lang={lang} t={t} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function PickerSkeleton() {
  return (
    <div className="bg-steel">
      <div className="mx-auto max-w-6xl px-4 pt-8">
        <div className="h-[150px] animate-pulse rounded-t-lg border-t-[6px] border-signal bg-card" />
      </div>
    </div>
  );
}

/** Dinamik qism: ?mod= yoki "garage" cookie'dan tanlangan mashina */
async function Garage({ lang, t, searchParams }: { lang: Locale; t: Dictionary; searchParams: Props["searchParams"] }) {
  const sp = await searchParams;
  const modId = await getGarageModId(sp.mod);
  const cat = typeof sp.cat === "string" ? sp.cat : null;

  const [vehicles, mod] = await Promise.all([
    getVehicleTree(t.fuel, t.units.now),
    modId ? getModification(modId) : Promise.resolve(null),
  ]);
  const parts = mod ? await getFittingParts(mod.id) : [];

  return (
    <>
      <div className="bg-steel">
        <div className="mx-auto max-w-6xl px-4 pt-8">
        <VehiclePicker
          key={mod?.id ?? "none"}
          lang={lang}
          vehicles={vehicles}
          labels={t.picker}
          initialModelId={mod?.modelId}
          initialModId={mod?.id}
        />
        </div>
      </div>
      {mod ? <Results lang={lang} t={t} mod={mod} parts={parts} cat={cat} /> : <HowItWorks t={t} />}
    </>
  );
}

function HowItWorks({ t }: { t: Dictionary }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
      <h2 className="font-heading text-4xl font-bold leading-none sm:text-5xl">{t.how.title}</h2>
      <ol className="mt-8 grid gap-6 sm:grid-cols-3">
        {t.how.steps.map((step, i) => (
          <li key={step.t} className="flex gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-signal font-heading text-3xl font-bold text-signal-foreground">
              {i + 1}
            </span>
            <div>
              <p className="text-lg font-semibold">{step.t}</p>
              <p className="mt-1 leading-relaxed text-muted-foreground">{step.d}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Results({
  lang,
  t,
  mod,
  parts,
  cat,
}: {
  lang: Locale;
  t: Dictionary;
  mod: NonNullable<Awaited<ReturnType<typeof getModification>>>;
  parts: FittingPart[];
  cat: string | null;
}) {
  // Yuqori darajali kategoriyalar (Tormoz, Dvigatel, ...) va ulardagi qismlar soni
  const tops = new Map<string, number>();
  for (const p of parts) tops.set(p.parentSlug, (tops.get(p.parentSlug) ?? 0) + 1);
  const topName = (slug: string) => {
    const p = parts.find((x) => x.parentSlug === slug)!;
    return (lang === "ru" ? p.parentRu : p.parentUz) ?? slug;
  };

  const shown = cat && tops.has(cat) ? parts.filter((p) => p.parentSlug === cat) : parts;
  const groups = Map.groupBy(shown, (p) => (lang === "ru" ? p.catRu : p.catUz));
  const href = (c: string | null) => `/${lang}?mod=${mod.id}${c ? `&cat=${c}` : ""}`;
  const chip = (active: boolean) =>
    cn(
      "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition",
      active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary",
    );

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <h2 className="font-heading text-3xl font-bold leading-tight sm:text-4xl">
        {carLabel(mod, t.units.now)} <span className="font-sans text-xl font-normal text-muted-foreground sm:text-2xl">{t.results.for}</span>
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {parts.length} {t.results.count}
      </p>

      {parts.length === 0 ? (
        <p className="mt-8 text-muted-foreground">{t.results.empty}</p>
      ) : (
        <nav className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1" aria-label={t.part.category}>
          <Link href={href(null)} scroll={false} className={chip(!cat || !tops.has(cat))}>
            {t.results.all} · {parts.length}
          </Link>
          {[...tops].map(([slug, n]) => (
            <Link key={slug} href={href(slug)} scroll={false} className={chip(cat === slug)}>
              {topName(slug)} · {n}
            </Link>
          ))}
        </nav>
      )}

      {[...groups].map(([name, items]) => (
        <div key={name} className="mt-8">
          <h3 className="mb-3 text-lg font-semibold">{name}</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((p) => (
              <PartCard key={p.id} lang={lang} t={t} part={p} fit={p.verified ? "verified" : "unverified"} />
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
