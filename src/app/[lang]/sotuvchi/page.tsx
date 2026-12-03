import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Phone } from "lucide-react";
import { getDictionary, hasLocale, type Dictionary, type Locale } from "@/i18n";
import { getSellerOrderItems, getSellerStats, nextStatus } from "@/lib/seller";
import { fmtPrice } from "@/lib/format";
import { advanceOrderItems } from "@/app/actions/seller";
import { SellerShell } from "@/components/seller-shell";
import { PayBadge, StatusBadge } from "@/components/order-status";

type Props = PageProps<"/[lang]/sotuvchi">;

export const metadata: Metadata = { title: "Sotuvchi kabineti — Mosqism", robots: { index: false } };

export default async function SellerOrdersPage({ params }: Props) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/40" />}>
        <SellerShell lang={lang} t={t} tab="orders">
          {({ seller }) => <Orders lang={lang} t={t} sellerId={seller.id} />}
        </SellerShell>
      </Suspense>
    </div>
  );
}

async function Orders({ lang, t, sellerId }: { lang: Locale; t: Dictionary; sellerId: number }) {
  const [stats, items] = await Promise.all([getSellerStats(sellerId), getSellerOrderItems(sellerId)]);
  const byOrder = Map.groupBy(items, (i) => i.orderId);
  const date = new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "uz-UZ", { dateStyle: "short", timeStyle: "short" });
  const cards: [string, string][] = [
    [t.seller.stats.newOrders, String(stats.newOrders)],
    [t.seller.stats.activeOffers, String(stats.active)],
    [t.seller.stats.outOfStock, String(stats.outOfStock)],
    [t.seller.stats.revenue, `${fmtPrice(stats.revenue)} ${t.units.sum}`],
  ];

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-xl bg-muted/50 p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-xl font-bold">{value}</p>
          </div>
        ))}
      </div>

      {byOrder.size === 0 ? (
        <p className="mt-8 text-muted-foreground">{t.seller.noOrders}</p>
      ) : (
        <div className="mt-6 space-y-4">
          {[...byOrder.values()].map((lines) => {
            const o = lines[0];
            const live = lines.filter((l) => l.status !== "bekor");
            const status = live[0]?.status ?? "bekor";
            const next = live.length ? nextStatus(status, o.delivery) : null;
            const sum = live.reduce((a, l) => a + l.qty * l.price, 0);
            return (
              <section key={o.orderId} className="rounded-xl border">
                <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b bg-muted/30 px-4 py-3 text-sm">
                  <span className="font-bold">#{o.orderId}</span>
                  <span className="text-muted-foreground">{date.format(o.createdAt)}</span>
                  <StatusBadge status={status} t={t} />
                  {o.paymentMethod !== "naqd" && <PayBadge status={o.paymentStatus} t={t} />}
                  <span className="ml-auto font-bold">
                    {fmtPrice(sum)} {t.units.sum}
                  </span>
                </header>
                <div className="grid gap-3 p-4 sm:grid-cols-[1fr_auto]">
                  <div className="text-sm">
                    <p>
                      {t.seller.buyer}: <b>{o.buyer}</b>
                      {o.phone && (
                        <a href={`tel:${o.phone}`} className="ml-2 inline-flex items-center gap-1 text-primary hover:underline">
                          <Phone className="size-3" aria-hidden /> {o.phone}
                        </a>
                      )}
                    </p>
                    <p className="text-muted-foreground">
                      {o.delivery === "olib_ketish" ? t.checkout.pickup : `${t.checkout.sellerDelivery}: ${o.address ?? ""}`} ·{" "}
                      {t.orders.payMethod[o.paymentMethod]}
                    </p>
                    <ul className="mt-2 space-y-1">
                      {lines.map((l) => (
                        <li key={l.itemId} className={l.status === "bekor" ? "text-muted-foreground line-through" : ""}>
                          {lang === "ru" ? l.nameRu : l.nameUz} <span className="font-mono text-xs">{l.partNumber}</span> — {l.qty} ×{" "}
                          {fmtPrice(l.price)}
                        </li>
                      ))}
                    </ul>
                  </div>
                  {next && (
                    <form action={advanceOrderItems} className="flex flex-wrap items-start gap-2 sm:flex-col sm:items-end">
                      <input type="hidden" name="orderId" value={o.orderId} />
                      <button className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/85">
                        → {t.orders.status[next]}
                      </button>
                      {status !== "yetkazildi" && (
                        <button name="cancel" value="1" className="h-10 rounded-lg border px-4 text-sm text-red-600 hover:bg-red-50">
                          {t.seller.cancelItems}
                        </button>
                      )}
                    </form>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
