import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { getDictionary, hasLocale, type Dictionary, type Locale } from "@/i18n";
import { getCurrentUser } from "@/lib/session";
import { getUserOrders } from "@/lib/orders";
import { fmtPrice } from "@/lib/format";
import { logout } from "@/app/actions/auth";
import { PayBadge, StatusBadge } from "@/components/order-status";

type Props = PageProps<"/[lang]/buyurtmalar">;

export const metadata: Metadata = { title: "Buyurtmalarim — Mosqism", robots: { index: false } };

export default async function OrdersPage({ params }: Props) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/40" />}>
        <OrdersView lang={lang} t={t} />
      </Suspense>
    </div>
  );
}

async function OrdersView({ lang, t }: { lang: Locale; t: Dictionary }) {
  const user = await getCurrentUser();
  if (!user) redirect(`/${lang}/kirish?next=${encodeURIComponent(`/${lang}/buyurtmalar`)}`);
  const orders = await getUserOrders(user.id);
  const date = new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "uz-UZ", { dateStyle: "medium", timeStyle: "short" });

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{t.orders.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {user.name}
            {user.phone && ` · ${user.phone}`}
            {" · "}
            <Link href={`/${lang}/kirish?link=1`} className="font-medium text-primary hover:underline">
              {t.auth.manage}
            </Link>
          </p>
          {!user.telegramId && (
            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              {t.auth.telegramHint}{" "}
              <Link href={`/${lang}/kirish?link=1`} className="font-semibold underline">
                {t.auth.manage}
              </Link>
            </p>
          )}
        </div>
        <form action={logout}>
          <input type="hidden" name="lang" value={lang} />
          <button className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm hover:border-red-300 hover:text-red-600">
            <LogOut className="size-4" aria-hidden /> {t.header.logout}
          </button>
        </form>
      </div>

      {orders.length === 0 ? (
        <p className="mt-8 text-muted-foreground">{t.orders.empty}</p>
      ) : (
        <ul className="mt-6 divide-y rounded-xl border">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/${lang}/buyurtmalar/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 hover:bg-muted/30">
                <span className="font-semibold">#{o.id}</span>
                <span className="text-sm text-muted-foreground">{date.format(o.createdAt)}</span>
                <StatusBadge status={o.status} t={t} />
                {o.paymentMethod !== "naqd" && <PayBadge status={o.paymentStatus} t={t} />}
                <span className="ml-auto font-bold">
                  {fmtPrice(o.total)} {t.units.sum}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
