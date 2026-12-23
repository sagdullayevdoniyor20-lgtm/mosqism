import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CheckCircle2, FileSpreadsheet } from "lucide-react";
import { getDictionary, hasLocale, type Dictionary, type Locale } from "@/i18n";
import { getCurrentUser } from "@/lib/session";
import { getSellerByUser } from "@/lib/auth";
import { getListingOptions } from "@/lib/listing";
import { ListingForm, ShopForm } from "@/components/listing-forms";
import { langAlternates } from "@/lib/seo";

type Props = PageProps<"/[lang]/elon-berish">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return { title: `${t.listing.title} — Mosqism`, description: t.listing.subtitle, alternates: langAlternates(lang, "/elon-berish") };
}

export default async function ListingPage({ params, searchParams }: Props) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  const L = t.listing;
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <h1 className="font-heading text-5xl font-bold leading-none sm:text-6xl">{L.title}</h1>
      <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">{L.subtitle}</p>
      <ul className="mt-5 grid gap-2 sm:grid-cols-2">
        {L.benefits.map((b) => (
          <li key={b} className="flex items-start gap-2 rounded-md bg-card px-3 py-2.5 text-sm">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> {b}
          </li>
        ))}
      </ul>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-lg bg-card" />}>
        <Step lang={lang} t={t} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Step({ lang, t, searchParams }: { lang: Locale; t: Dictionary; searchParams: Props["searchParams"] }) {
  const L = t.listing;
  const user = await getCurrentUser();

  if (!user)
    return (
      <section className="mt-8 rounded-lg border-2 bg-card p-6 text-center">
        <h2 className="text-lg font-bold">{L.loginTitle}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{L.loginText}</p>
        <Link
          href={`/${lang}/kirish?next=${encodeURIComponent(`/${lang}/elon-berish`)}`}
          className="mt-4 inline-flex h-12 items-center rounded-md bg-primary px-6 font-semibold text-primary-foreground hover:bg-primary/85"
        >
          {L.login}
        </Link>
      </section>
    );

  if (user.role === "admin") return <p className="mt-8 rounded-lg border-2 bg-card p-6 text-muted-foreground">{L.adminNote}</p>;

  const seller = user.role === "seller" ? await getSellerByUser(user.id) : null;
  if (!seller)
    return (
      <section className="mt-8 rounded-lg border-2 bg-card p-5 sm:p-6">
        <h2 className="font-heading text-2xl font-bold">{L.shopTitle}</h2>
        <p className="mb-5 mt-1 text-sm text-muted-foreground">{L.shopText}</p>
        <ShopForm lang={lang} t={L} />
      </section>
    );

  const [options, sp] = await Promise.all([getListingOptions(), searchParams]);
  const createdId = typeof sp.qism === "string" && /^\d+$/.test(sp.qism) ? sp.qism : null;
  return (
    <>
      {createdId && (
        <div role="status" className="mt-8 rounded-xl bg-success-soft p-4">
          <p className="flex items-center gap-2 font-semibold text-success">
            <CheckCircle2 className="size-5" aria-hidden /> {L.success}
          </p>
          <p className="mt-2 flex flex-wrap gap-4 text-sm font-medium">
            <Link href={`/${lang}/qism/${createdId}`} className="text-primary hover:underline">
              {L.viewPart} →
            </Link>
            <Link href={`/${lang}/sotuvchi/takliflar`} className="text-primary hover:underline">
              {L.myOffers} →
            </Link>
          </p>
        </div>
      )}
      <section className="mt-10">
        <h2 className="font-heading text-3xl font-bold">{L.formTitle}</h2>
        <p className="mb-5 mt-1 text-sm text-muted-foreground">{seller.shopName}</p>
        <ListingForm key={createdId ?? "new"} lang={lang} t={L} options={options} conditions={t.part.conditions} />
      </section>
      <Link href={`/${lang}/sotuvchi/import`} className="mt-4 flex items-center gap-2 text-sm font-medium text-primary hover:underline">
        <FileSpreadsheet className="size-4" aria-hidden /> {L.bulk}
      </Link>
    </>
  );
}
