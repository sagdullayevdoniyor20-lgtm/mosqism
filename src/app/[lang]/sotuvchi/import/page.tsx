import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary, hasLocale } from "@/i18n";
import { SellerShell } from "@/components/seller-shell";
import { ImportForm } from "@/components/import-form";

type Props = PageProps<"/[lang]/sotuvchi/import">;

export const metadata: Metadata = { title: "Prays-list import — Mosqism", robots: { index: false } };

const EXAMPLE = `part_number;price;stock;condition
DEMO-GM-1000;189000;10;yangi
DEMO-BOSCH-1001;152000;4;yangi
DEMO-GM-1008;250000;1;bu_a`;

export default async function SellerImportPage({ params }: Props) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  const T = t.seller.import;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/40" />}>
        <SellerShell lang={lang} t={t} tab="import">
          {() => (
            <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
              <section className="rounded-xl border p-5">
                <h2 className="font-bold">{T.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{T.help}</p>
                <div className="mt-5">
                  <ImportForm t={T} />
                </div>
              </section>
              <aside className="rounded-xl border p-5">
                <h2 className="text-sm font-bold">{T.example}</h2>
                <pre className="mt-2 overflow-x-auto rounded-lg bg-muted p-3 text-xs leading-relaxed">{EXAMPLE}</pre>
              </aside>
            </div>
          )}
        </SellerShell>
      </Suspense>
    </div>
  );
}
