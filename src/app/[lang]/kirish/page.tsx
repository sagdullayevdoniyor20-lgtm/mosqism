import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { FlaskConical, Send } from "lucide-react";
import { getDictionary, hasLocale, type Dictionary, type Locale } from "@/i18n";
import { getSessionUserId } from "@/lib/session";
import { safeNext } from "@/lib/telegram";
import { devLogin } from "@/app/actions/auth";
import { BotLogin } from "@/components/bot-login";
import { TelegramLogin } from "@/components/telegram-login";

type Props = PageProps<"/[lang]/kirish">;

export const metadata: Metadata = { title: "Kirish — Mosqism", robots: { index: false } };

export default async function LoginPage({ params, searchParams }: Props) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-extrabold tracking-tight">{t.auth.title}</h1>
      <p className="mt-2 text-muted-foreground">{t.auth.subtitle}</p>
      <Suspense fallback={<div className="mt-8 h-40 animate-pulse rounded-xl bg-muted/40" />}>
        <LoginOptions lang={lang} t={t} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LoginOptions({ lang, t, searchParams }: { lang: Locale; t: Dictionary; searchParams: Props["searchParams"] }) {
  const sp = await searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null, `/${lang}`);
  if (await getSessionUserId()) redirect(next);

  const bot = (process.env.TELEGRAM_BOT_USERNAME ?? process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME)?.replace(/^@/, "");
  const configured = Boolean(bot && process.env.TELEGRAM_BOT_TOKEN);
  const authUrl = `/api/auth/telegram?lang=${lang}&next=${encodeURIComponent(next)}`;

  return (
    <div className="mt-8 space-y-6">
      {sp.error === "telegram" && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{t.auth.error}</p>}

      <section className="rounded-xl border p-5">
        {configured && bot ? (
          <div className="space-y-4">
            <TelegramLogin bot={bot} authUrl={authUrl} />
            <BotLogin next={next} t={t.auth} />
          </div>
        ) : (
          <p className="flex gap-3 text-sm text-muted-foreground">
            <Send className="mt-0.5 size-5 shrink-0 text-[#229ED9]" aria-hidden /> {t.auth.notConfigured}
          </p>
        )}
      </section>

      {process.env.NODE_ENV !== "production" && (
        <section className="rounded-xl border border-dashed border-amber-400 bg-amber-50 p-5">
          <p className="flex items-center gap-2 font-semibold text-amber-800">
            <FlaskConical className="size-4" aria-hidden /> {t.auth.devTitle}
          </p>
          <p className="mt-1 text-sm text-amber-800/80">{t.auth.devNote}</p>
          <form action={devLogin} className="mt-4 grid gap-2">
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="next" value={next} />
            <button name="role" value="buyer" className="h-11 w-full rounded-lg bg-[#1F2937] font-semibold text-white hover:bg-black">
              {t.auth.devButton}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button name="role" value="seller" className="h-10 rounded-lg border border-amber-400 bg-white text-sm font-medium text-amber-900 hover:bg-amber-100">
                {t.auth.devSeller}
              </button>
              <button name="role" value="admin" className="h-10 rounded-lg border border-amber-400 bg-white text-sm font-medium text-amber-900 hover:bg-amber-100">
                {t.auth.devAdmin}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
