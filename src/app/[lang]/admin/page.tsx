import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { BadgeCheck, ShieldAlert } from "lucide-react";
import { getDictionary, hasLocale, type Dictionary, type Locale } from "@/i18n";
import { getCurrentUser } from "@/lib/session";
import { getAdminSellers, getUnmatchedImports, getUnverifiedFitments } from "@/lib/admin";
import { carLabel, fmtPrice } from "@/lib/format";
import { resolveImportRow, reviewFitment, setSellerVerified } from "@/app/actions/admin";

type Props = PageProps<"/[lang]/admin">;

export const metadata: Metadata = { title: "Admin — Mosqism", robots: { index: false } };

export default async function AdminPage({ params }: Props) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-extrabold tracking-tight">{t.admin.title}</h1>
      <Suspense fallback={<div className="mt-6 h-64 animate-pulse rounded-xl bg-muted/40" />}>
        <AdminView lang={lang} t={t} />
      </Suspense>
    </div>
  );
}

async function AdminView({ lang, t }: { lang: Locale; t: Dictionary }) {
  const user = await getCurrentUser();
  if (!user) redirect(`/${lang}/kirish?next=${encodeURIComponent(`/${lang}/admin`)}`);
  if (user.role !== "admin")
    return (
      <p className="mt-6 flex items-center gap-2 rounded-xl border p-6 text-muted-foreground">
        <ShieldAlert className="size-5" aria-hidden /> {t.admin.notAdmin}
      </p>
    );

  const [sellers, fitments, unmatched] = await Promise.all([getAdminSellers(), getUnverifiedFitments(), getUnmatchedImports()]);
  const A = t.admin;
  const btn = "h-8 rounded-md border px-3 text-xs font-medium";

  return (
    <div className="mt-6 space-y-8">
      <section>
        <h2 className="text-lg font-bold">{A.sellers}</h2>
        <ul className="mt-3 divide-y rounded-xl border">
          {sellers.map((sl) => (
            <li key={sl.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 font-semibold">
                  {sl.shopName} {sl.verified && <BadgeCheck className="size-4 text-primary" aria-label={A.verified} />}
                </p>
                <p className="text-xs text-muted-foreground">
                  {sl.address} · {sl.offers} {t.seller.tabs.offers.toLowerCase()}
                </p>
              </div>
              <form action={setSellerVerified}>
                <input type="hidden" name="sellerId" value={sl.id} />
                <input type="hidden" name="verified" value={sl.verified ? "0" : "1"} />
                <button className={sl.verified ? `${btn} text-muted-foreground hover:text-red-600` : `${btn} border-primary bg-primary text-primary-foreground`}>
                  {sl.verified ? A.unverify : A.verify}
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-bold">
          {A.fitments} · {fitments.length}
        </h2>
        <p className="text-sm text-muted-foreground">{A.fitmentsHelp}</p>
        {fitments.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">{A.none}</p>
        ) : (
          <ul className="mt-3 divide-y rounded-xl border">
            {fitments.map((f) => (
              <li key={`${f.partId}-${f.modId}`} className="flex flex-wrap items-center gap-3 p-3 text-sm">
                <div className="min-w-0 flex-1">
                  <Link href={`/${lang}/qism/${f.partId}`} className="font-medium hover:text-primary">
                    {lang === "ru" ? f.nameRu : f.nameUz} · {f.brand}
                  </Link>
                  <span className="ml-2 font-mono text-xs text-muted-foreground">{f.partNumber}</span>
                  <p className="text-xs text-muted-foreground">
                    → Chevrolet {carLabel(f, t.units.now)} · {f.source}
                  </p>
                </div>
                <form action={reviewFitment} className="flex gap-2">
                  <input type="hidden" name="partId" value={f.partId} />
                  <input type="hidden" name="modId" value={f.modId} />
                  <button name="decision" value="approve" className={`${btn} border-success text-success hover:bg-success-soft`}>
                    {A.approve}
                  </button>
                  <button name="decision" value="remove" className={`${btn} text-red-600 hover:bg-red-50`}>
                    {A.remove}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-lg font-bold">
          {A.unmatched} · {unmatched.length}
        </h2>
        <p className="text-sm text-muted-foreground">{A.unmatchedHelp}</p>
        {unmatched.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">{A.none}</p>
        ) : (
          <ul className="mt-3 divide-y rounded-xl border">
            {unmatched.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
                <div className="min-w-0 flex-1">
                  <span className="font-mono font-medium">{r.raw.partNumber}</span>
                  <span className="ml-2 text-muted-foreground">
                    {r.seller} · {fmtPrice(r.raw.price)} {t.units.sum} · {r.raw.stock} {t.cart.pieces} · {r.raw.condition}
                  </span>
                </div>
                <form action={resolveImportRow} className="flex gap-2">
                  <input type="hidden" name="rowId" value={r.id} />
                  <input name="partId" type="number" min={1} placeholder={A.partId} aria-label={A.partId} className="h-8 w-24 rounded-md border px-2 text-xs" />
                  <button name="decision" value="link" className={`${btn} border-primary text-primary hover:bg-accent`}>
                    {A.link}
                  </button>
                  <button name="decision" value="skip" className={`${btn} text-muted-foreground`}>
                    {A.skip}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
