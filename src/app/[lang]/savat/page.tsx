import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Minus, Plus, Store, Trash2 } from "lucide-react";
import { getDictionary, hasLocale, type Dictionary, type Locale } from "@/i18n";
import { readCart } from "@/lib/cart";
import { getCartOffers, type CartOffer } from "@/lib/queries";
import { getCurrentUser } from "@/lib/session";
import { fmtPrice } from "@/lib/format";
import { setCartQty } from "@/app/actions/cart";
import { CheckoutForm } from "@/components/checkout-form";

type Props = PageProps<"/[lang]/savat">;

export const metadata: Metadata = { title: "Savat — Mosqism", robots: { index: false } };

export default async function CartPage({ params }: Props) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-extrabold tracking-tight">{t.cart.title}</h1>
      <Suspense fallback={<div className="mt-6 h-64 animate-pulse rounded-xl bg-muted/40" />}>
        <CartView lang={lang} t={t} />
      </Suspense>
    </div>
  );
}

async function CartView({ lang, t }: { lang: Locale; t: Dictionary }) {
  const [cart, user] = await Promise.all([readCart(), getCurrentUser()]);
  const offers = await getCartOffers(Object.keys(cart).map(Number));

  if (offers.length === 0)
    return (
      <div className="mt-6 rounded-xl border border-dashed p-10 text-center">
        <p className="text-muted-foreground">{t.cart.empty}</p>
        <Link href={`/${lang}`} className="mt-4 inline-block rounded-lg bg-primary px-5 py-2.5 font-semibold text-primary-foreground">
          {t.cart.toCatalog}
        </Link>
      </div>
    );

  const bySeller = Map.groupBy(offers, (o) => o.sellerId);
  const total = offers.reduce((sum, o) => sum + o.price * (cart[o.offerId] ?? 0), 0);
  const count = offers.reduce((sum, o) => sum + (cart[o.offerId] ?? 0), 0);
  const allDeliver = offers.every((o) => o.delivers);

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
      <div className="space-y-4">
        {[...bySeller.values()].map((items) => (
          <section key={items[0].sellerId} className="rounded-xl border">
            <header className="flex items-center gap-2 border-b bg-muted/30 px-4 py-3 text-sm">
              <Store className="size-4 text-primary" aria-hidden />
              <span className="font-semibold">{items[0].seller}</span>
              <span className="truncate text-muted-foreground">· {items[0].address}</span>
            </header>
            <ul className="divide-y">
              {items.map((o) => (
                <CartLine key={o.offerId} o={o} qty={cart[o.offerId] ?? 0} lang={lang} t={t} />
              ))}
            </ul>
            <p className="border-t px-4 py-2.5 text-right text-sm">
              {t.cart.subtotal}:{" "}
              <b>
                {fmtPrice(items.reduce((s, o) => s + o.price * (cart[o.offerId] ?? 0), 0))} {t.units.sum}
              </b>
            </p>
          </section>
        ))}
      </div>

      <aside className="rounded-xl border p-5 lg:sticky lg:top-20">
        <p className="flex items-baseline justify-between">
          <span className="text-muted-foreground">
            {t.cart.total} · {count} {t.cart.pieces}
          </span>
          <span className="text-2xl font-extrabold">
            {fmtPrice(total)} {t.units.sum}
          </span>
        </p>
        <hr className="my-5" />
        {user ? (
          <>
            <h2 className="mb-4 font-bold">{t.checkout.title}</h2>
            <CheckoutForm lang={lang} t={t.checkout} allDeliver={allDeliver} defaultPhone={user.phone ?? "+998 "} />
          </>
        ) : (
          <Link
            href={`/${lang}/kirish?next=${encodeURIComponent(`/${lang}/savat`)}`}
            className="flex h-12 items-center justify-center rounded-lg bg-primary font-semibold text-primary-foreground hover:bg-primary/85"
          >
            {t.checkout.loginFirst}
          </Link>
        )}
      </aside>
    </div>
  );
}

function CartLine({ o, qty, lang, t }: { o: CartOffer; qty: number; lang: Locale; t: Dictionary }) {
  const available = o.active && o.stock > 0;
  const btn = "grid size-8 place-items-center rounded-md border hover:border-primary hover:text-primary disabled:opacity-40";
  return (
    <li className="grid gap-3 p-4 sm:grid-cols-[1fr_auto_auto] sm:items-center">
      <div>
        <Link href={`/${lang}/qism/${o.partId}`} className="font-semibold hover:text-primary">
          {lang === "ru" ? o.nameRu : o.nameUz}
        </Link>
        <p className="text-sm text-muted-foreground">
          {o.brand} · <span className="font-mono text-xs">{o.partNumber}</span>
          {o.condition !== "yangi" && <span className="ml-2 text-amber-700">B/u</span>}
        </p>
        {!available ? (
          <p className="mt-1 text-xs font-medium text-red-600">{t.cart.notAvailable}</p>
        ) : qty > o.stock ? (
          <p className="mt-1 text-xs font-medium text-red-600">{t.cart.onlyLeft.replace("{n}", String(o.stock))}</p>
        ) : null}
      </div>
      <form action={setCartQty} className="flex items-center gap-2" aria-label={t.cart.qty}>
        <input type="hidden" name="offerId" value={o.offerId} />
        <button name="qty" value={qty - 1} className={btn} aria-label="−">
          <Minus className="size-4" aria-hidden />
        </button>
        <span className="w-6 text-center font-semibold">{qty}</span>
        <button name="qty" value={qty + 1} className={btn} disabled={!available || qty >= o.stock} aria-label="+">
          <Plus className="size-4" aria-hidden />
        </button>
        <button name="qty" value={0} className="ml-1 p-1.5 text-muted-foreground hover:text-red-600" aria-label={t.cart.remove}>
          <Trash2 className="size-4" aria-hidden />
        </button>
      </form>
      <p className="text-right font-bold sm:w-32">
        {fmtPrice(o.price * qty)} {t.units.sum}
      </p>
    </li>
  );
}
