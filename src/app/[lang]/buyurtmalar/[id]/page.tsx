import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { CircleCheck, MapPin, Store } from "lucide-react";
import { getDictionary, hasLocale, type Dictionary, type Locale } from "@/i18n";
import { getSessionUserId } from "@/lib/session";
import { getUserOrder, type UserOrder } from "@/lib/orders";
import { fmtPrice } from "@/lib/format";
import { cancelOrder } from "@/app/actions/order";
import { PayBadge, StatusBadge } from "@/components/order-status";

type Props = PageProps<"/[lang]/buyurtmalar/[id]">;

export const metadata: Metadata = { title: "Buyurtma — Mosqism", robots: { index: false } };

export default function OrderPage({ params, searchParams }: Props) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/40" />}>
        <OrderView params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function OrderView({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !/^\d+$/.test(id)) notFound();
  const userId = await getSessionUserId();
  if (!userId) redirect(`/${lang}/kirish?next=${encodeURIComponent(`/${lang}/buyurtmalar/${id}`)}`);
  const [t, order, sp] = await Promise.all([getDictionary(lang), getUserOrder(Number(id), userId), searchParams]);
  if (!order) notFound();
  return <Order lang={lang} t={t} order={order} fresh={sp.yangi === "1"} />;
}

function Order({ lang, t, order, fresh }: { lang: Locale; t: Dictionary; order: UserOrder; fresh: boolean }) {
  const date = new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "uz-UZ", { dateStyle: "medium", timeStyle: "short" });
  const bySeller = Map.groupBy(order.items, (i) => i.sellerId);
  const needsPay = order.paymentMethod !== "naqd" && order.paymentStatus === "kutilmoqda" && order.status !== "bekor";

  return (
    <>
      {fresh && order.status !== "bekor" && (
        <div className="mb-6 flex gap-3 rounded-xl bg-success-soft p-4 text-success">
          <CircleCheck className="size-6 shrink-0" aria-hidden />
          <div>
            <p className="font-bold">{t.orders.created}</p>
            <p className="text-sm">{t.orders.createdNote}</p>
          </div>
        </div>
      )}

      <Link href={`/${lang}/buyurtmalar`} className="text-sm text-muted-foreground hover:text-primary">
        ← {t.orders.title}
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">
          {t.orders.order} #{order.id}
        </h1>
        <StatusBadge status={order.status} t={t} />
        {order.paymentMethod !== "naqd" && <PayBadge status={order.paymentStatus} t={t} />}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        {date.format(order.createdAt)} · {t.orders.payMethod[order.paymentMethod]}
        {order.delivery === "sotuvchi_yetkazadi" && order.address && ` · ${t.orders.deliveryTo}: ${order.address}`}
      </p>

      {needsPay && (
        <Link
          href={`/${lang}/tolov/${order.id}`}
          className="mt-4 inline-flex h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/85"
        >
          {t.orders.pay} · {fmtPrice(order.total)} {t.units.sum}
        </Link>
      )}

      <h2 className="mt-8 font-bold">{t.orders.items}</h2>
      <div className="mt-3 space-y-4">
        {[...bySeller.values()].map((items) => (
          <section key={items[0].sellerId} className="rounded-xl border">
            <header className="flex flex-wrap items-center gap-2 border-b bg-muted/30 px-4 py-3 text-sm">
              <Store className="size-4 text-primary" aria-hidden />
              <span className="font-semibold">{items[0].seller}</span>
              <StatusBadge status={items[0].status} t={t} />
              {order.delivery === "olib_ketish" && (
                <span className="flex w-full items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="size-3" aria-hidden /> {t.orders.pickupAt}: {items[0].address}
                </span>
              )}
            </header>
            <ul className="divide-y">
              {items.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-4 p-4">
                  <div>
                    <Link href={`/${lang}/qism/${i.partId}`} className="font-medium hover:text-primary">
                      {lang === "ru" ? i.nameRu : i.nameUz}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {i.brand} · {i.partNumber} · {i.qty} {t.cart.pieces} × {fmtPrice(i.price)}
                    </p>
                  </div>
                  <p className="font-bold">
                    {fmtPrice(i.qty * i.price)} {t.units.sum}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-4 text-right text-lg">
        {t.cart.total}: <b>{fmtPrice(order.total)} {t.units.sum}</b>
      </p>

      <h2 className="mt-8 font-bold">{t.orders.history}</h2>
      <ol className="mt-3 space-y-2 border-l-2 border-primary/30 pl-4 text-sm">
        {order.log.map((l, idx) => (
          <li key={idx}>
            <StatusBadge status={l.status} t={t} /> <span className="ml-2 text-muted-foreground">{date.format(l.at)}</span>
          </li>
        ))}
      </ol>

      {order.status === "yangi" && (
        <form action={cancelOrder} className="mt-8">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="orderId" value={order.id} />
          <button className="rounded-lg border px-4 py-2 text-sm text-red-600 hover:border-red-300 hover:bg-red-50">{t.orders.cancel}</button>
        </form>
      )}
    </>
  );
}
