import Link from "next/link";
import { LayoutDashboard, Package, ShoppingCart, User } from "lucide-react";
import type { Dictionary, Locale } from "@/i18n";
import { getCurrentUser } from "@/lib/session";
import { cartCount, readCart } from "@/lib/cart";

/** Sarlavhadagi dinamik qism (cookie) — Suspense ichida ishlatiladi. */
export async function HeaderUser({ lang, t }: { lang: Locale; t: Dictionary }) {
  const [user, cart] = await Promise.all([getCurrentUser(), readCart()]);
  const count = cartCount(cart);

  const cabinet = user?.role === "seller" ? "/sotuvchi" : user?.role === "admin" ? "/admin" : null;

  return (
    <div className="flex shrink-0 items-center gap-1 text-white">
      {cabinet && (
        <Link
          href={`/${lang}${cabinet}`}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-signal hover:bg-white/10"
          title={user?.role === "admin" ? t.header.admin : t.header.cabinet}
        >
          <LayoutDashboard className="size-5" aria-hidden />
          <span className="hidden md:inline">{user?.role === "admin" ? t.header.admin : t.header.cabinet}</span>
        </Link>
      )}
      {user ? (
        <Link
          href={`/${lang}/buyurtmalar`}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium hover:bg-white/10"
          title={t.header.orders}
        >
          <Package className="size-5" aria-hidden />
          <span className="hidden max-w-28 truncate md:inline">{user.name}</span>
          <span className="sr-only md:hidden">{t.header.orders}</span>
        </Link>
      ) : (
        <Link
          href={`/${lang}/kirish`}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium hover:bg-white/10"
        >
          <User className="size-5" aria-hidden />
          <span className="hidden md:inline">{t.header.login}</span>
          <span className="sr-only md:hidden">{t.header.login}</span>
        </Link>
      )}
      <Link
        href={`/${lang}/savat`}
        className="relative inline-flex items-center rounded-lg p-2 hover:bg-white/10"
        aria-label={`${t.header.cart}${count ? ` (${count})` : ""}`}
      >
        <ShoppingCart className="size-5" aria-hidden />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full bg-signal px-1 text-center text-[11px] font-bold leading-5 text-signal-foreground">
            {count}
          </span>
        )}
      </Link>
    </div>
  );
}
