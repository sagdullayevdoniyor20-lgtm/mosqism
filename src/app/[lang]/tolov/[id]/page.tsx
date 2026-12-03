import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { FlaskConical } from "lucide-react";
import { getDictionary, hasLocale, type Dictionary, type Locale } from "@/i18n";
import { getSessionUserId } from "@/lib/session";
import { getUserOrder } from "@/lib/orders";
import { fmtPrice } from "@/lib/format";
import { confirmTestPayment } from "@/app/actions/order";

type Props = PageProps<"/[lang]/tolov/[id]">;

export const metadata: Metadata = { title: "To'lov — Mosqism", robots: { index: false } };

export default function PaymentPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/40" />}>
        <PaymentView params={params} />
      </Suspense>
    </div>
  );
}

async function PaymentView({ params }: { params: Props["params"] }) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !/^\d+$/.test(id)) notFound();
  const userId = await getSessionUserId();
  if (!userId) redirect(`/${lang}/kirish?next=${encodeURIComponent(`/${lang}/tolov/${id}`)}`);
  const [t, order] = await Promise.all([getDictionary(lang), getUserOrder(Number(id), userId)]);
  if (!order) notFound();
  return <Pay lang={lang} t={t} order={order} />;
}

function Pay({ lang, t, order }: { lang: Locale; t: Dictionary; order: NonNullable<Awaited<ReturnType<typeof getUserOrder>>> }) {
  const payable = order.paymentMethod !== "naqd" && order.paymentStatus === "kutilmoqda" && order.status !== "bekor";
  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">
        {t.payment.title} · {t.orders.order} #{order.id}
      </h1>
      <p className="mt-4 flex gap-2 rounded-lg border border-dashed border-amber-400 bg-amber-50 p-3 text-sm text-amber-800">
        <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden /> {t.payment.testBanner}
      </p>
      <div className="mt-6 rounded-xl border p-5">
        <p className="text-sm text-muted-foreground">
          {t.payment.amount} · {t.orders.payMethod[order.paymentMethod]}
        </p>
        <p className="mt-1 text-3xl font-extrabold">
          {fmtPrice(order.total)} {t.units.sum}
        </p>
        {payable ? (
          <form action={confirmTestPayment} className="mt-6 space-y-3">
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="orderId" value={order.id} />
            <button className="h-12 w-full rounded-lg bg-primary font-semibold text-primary-foreground hover:bg-primary/85">
              {t.payment.confirm}
            </button>
            <Link href={`/${lang}/buyurtmalar/${order.id}`} className="block text-center text-sm text-muted-foreground hover:text-primary">
              {t.payment.later}
            </Link>
          </form>
        ) : (
          <p className="mt-4 text-sm">
            {t.payment.paid}{" "}
            <Link href={`/${lang}/buyurtmalar/${order.id}`} className="font-medium text-primary hover:underline">
              {t.orders.order} #{order.id} →
            </Link>
          </p>
        )}
      </div>
    </>
  );
}
