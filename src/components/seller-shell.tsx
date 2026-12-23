import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert, Store } from "lucide-react";
import type { Dictionary, Locale } from "@/i18n";
import { getSellerContext } from "@/lib/auth";
import { getSessionUserId } from "@/lib/session";
import { cn } from "@/lib/utils";

type Tab = "orders" | "offers" | "import";
const HREF: Record<Tab, string> = { orders: "", offers: "/takliflar", import: "/import" };

/** Sotuvchi sahifalari uchun umumiy qobiq: ruxsat tekshiruvi + tablar. Suspense ichida. */
export async function SellerShell({
  lang,
  t,
  tab,
  children,
}: {
  lang: Locale;
  t: Dictionary;
  tab: Tab;
  children: (ctx: NonNullable<Awaited<ReturnType<typeof getSellerContext>>>) => React.ReactNode;
}) {
  const ctx = await getSellerContext();
  if (!ctx) {
    if (!(await getSessionUserId())) redirect(`/${lang}/kirish?next=${encodeURIComponent(`/${lang}/sotuvchi${HREF[tab]}`)}`);
    return (
      <p className="flex items-center gap-2 rounded-xl border p-6 text-muted-foreground">
        <ShieldAlert className="size-5" aria-hidden /> {t.seller.notSeller}
      </p>
    );
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Store className="size-6 text-primary" aria-hidden />
        <h1 className="text-2xl font-extrabold tracking-tight">{ctx.seller.shopName}</h1>
        <span className="text-sm text-muted-foreground">· {t.seller.cabinet}</span>
      </div>
      {!ctx.seller.verified && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{t.seller.unverified}</p>}
      {!ctx.user.telegramId && (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          {t.auth.telegramHint}{" "}
          <Link href={`/${lang}/kirish?link=1`} className="font-semibold underline">
            {t.auth.manage}
          </Link>
        </p>
      )}
      <nav className="mt-5 flex gap-1 border-b">
        {(Object.keys(HREF) as Tab[]).map((k) => (
          <Link
            key={k}
            href={`/${lang}/sotuvchi${HREF[k]}`}
            className={cn(
              "-mb-px border-b-2 px-4 py-2.5 text-sm font-medium",
              k === tab ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.seller.tabs[k]}
          </Link>
        ))}
      </nav>
      <div className="mt-6">{children(ctx)}</div>
    </>
  );
}
