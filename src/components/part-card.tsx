import Link from "next/link";
import { CircleCheck, CircleHelp, CircleX, Store } from "lucide-react";
import type { Dictionary, Locale } from "@/i18n";
import { fmtPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export type Fit = "verified" | "unverified" | "no" | null;

export function FitBadge({ fit, t }: { fit: Fit; t: Dictionary }) {
  if (fit === "verified")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success">
        <CircleCheck className="size-3.5" aria-hidden /> {t.results.fits} · {t.results.verified}
      </span>
    );
  if (fit === "unverified")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
        <CircleHelp className="size-3.5" aria-hidden /> {t.results.fits} · {t.results.sellerInfo}
      </span>
    );
  if (fit === "no")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-600">
        <CircleX className="size-3.5" aria-hidden /> {t.part.notFitsYour}
      </span>
    );
  return null;
}

export function Price({ value, lang, t, className }: { value: number; lang: Locale; t: Dictionary; className?: string }) {
  return (
    <p className={cn("font-bold", className)}>
      {lang === "ru" && <span className="mr-1 text-xs font-normal text-muted-foreground">{t.results.from}</span>}
      {fmtPrice(value)} {t.units.sum}
      {lang === "uz" && <span className="ml-1 text-xs font-normal text-muted-foreground">{t.results.from}</span>}
    </p>
  );
}

export function PartCard({
  lang,
  t,
  part,
  fit,
}: {
  lang: Locale;
  t: Dictionary;
  part: { id: number; nameUz: string; nameRu: string; brand: string; partNumber: string; isOem: boolean; minPrice: number | null; sellers: number };
  fit: Fit;
}) {
  return (
    <Link
      href={`/${lang}/qism/${part.id}`}
      className={cn(
        "flex flex-col rounded-xl border bg-card p-4 transition hover:border-primary/50 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-primary",
        fit === "no" && "opacity-70",
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <FitBadge fit={fit} t={t} />
        <span className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">
          {part.isOem ? t.results.original : t.results.analog}
        </span>
      </div>
      <p className="mt-3 font-semibold leading-snug">{lang === "ru" ? part.nameRu : part.nameUz}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">
        {part.brand} · <span className="font-mono text-xs">{part.partNumber}</span>
      </p>
      <div className="mt-auto flex items-end justify-between pt-4">
        {part.minPrice ? (
          <Price value={part.minPrice} lang={lang} t={t} className="text-lg" />
        ) : (
          <p className="text-sm text-muted-foreground">{t.results.noOffers}</p>
        )}
        {part.sellers > 0 && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Store className="size-3.5" aria-hidden /> {part.sellers} {t.results.sellers}
          </span>
        )}
      </div>
    </Link>
  );
}
