import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { CircleCheck, CircleDashed, FlaskConical, Send } from "lucide-react";
import { getDictionary, hasLocale, type Dictionary, type Locale } from "@/i18n";
import { getCurrentUser, type CurrentUser } from "@/lib/session";
import { safeNext } from "@/lib/telegram";
import { googleConfig } from "@/lib/google";
import { devLogin } from "@/app/actions/auth";
import { BotLogin } from "@/components/bot-login";
import { TelegramLogin } from "@/components/telegram-login";
import { GoogleButton } from "@/components/google-button";

type Props = PageProps<"/[lang]/kirish">;

export const metadata: Metadata = { title: "Kirish — Mosqism", robots: { index: false } };

export default async function LoginPage({ params, searchParams }: Props) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted/40" />}>
        <LoginOptions lang={lang} t={t} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function telegramBot() {
  const bot = (process.env.TELEGRAM_BOT_USERNAME ?? process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME)?.replace(/^@/, "");
  return bot && process.env.TELEGRAM_BOT_TOKEN ? bot : null;
}

function errorText(t: Dictionary, error: unknown) {
  switch (error) {
    case "telegram":
      return t.auth.error;
    case "google":
      return t.auth.googleError;
    case "google_taken":
      return t.auth.googleTaken;
    case "telegram_taken":
      return t.auth.telegramTaken;
    default:
      return null;
  }
}

async function LoginOptions({ lang, t, searchParams }: { lang: Locale; t: Dictionary; searchParams: Props["searchParams"] }) {
  const sp = await searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null, `/${lang}`);
  const user = await getCurrentUser();
  const error = errorText(t, sp.error);

  // ?link=1 — kirgan foydalanuvchi ikkinchi kirish usulini ulaydi
  if (user && sp.link === "1") return <LinkOptions lang={lang} t={t} user={user} error={error} />;
  if (user) redirect(next);

  const bot = telegramBot();
  const google = Boolean(googleConfig());
  const authUrl = `/api/auth/telegram?lang=${lang}&next=${encodeURIComponent(next)}`;
  const googleUrl = `/api/auth/google?lang=${lang}&next=${encodeURIComponent(next)}`;

  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">{t.auth.title}</h1>
      <p className="mt-2 text-muted-foreground">{google ? t.auth.subtitleAll : t.auth.subtitle}</p>

      <div className="mt-8 space-y-6">
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}

        <section className="rounded-xl border p-5">
          {bot ? (
            <div className="space-y-4">
              <TelegramLogin bot={bot} authUrl={authUrl} />
              <BotLogin next={next} t={t.auth} />
            </div>
          ) : (
            <p className="flex gap-3 text-sm text-muted-foreground">
              <Send className="mt-0.5 size-5 shrink-0 text-[#229ED9]" aria-hidden /> {t.auth.notConfigured}
            </p>
          )}
          {google && (
            <>
              <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                {t.auth.or}
                <span className="h-px flex-1 bg-border" />
              </div>
              <GoogleButton href={googleUrl} label={t.auth.google} />
            </>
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
    </>
  );
}

/** Kirgan foydalanuvchi: qaysi usullar ulangan, yo'qlarini ulash. */
function LinkOptions({ lang, t, user, error }: { lang: Locale; t: Dictionary; user: CurrentUser; error: string | null }) {
  const bot = telegramBot();
  const google = Boolean(googleConfig());
  const here = `/${lang}/kirish?link=1`;

  const status = (on: boolean) =>
    on ? (
      <span className="inline-flex items-center gap-1 text-sm font-medium text-green-700">
        <CircleCheck className="size-4" aria-hidden /> {t.auth.linked}
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
        <CircleDashed className="size-4" aria-hidden /> {t.auth.notLinked}
      </span>
    );

  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">{t.auth.linkTitle}</h1>
      <p className="mt-2 text-muted-foreground">{t.auth.linkSubtitle}</p>

      <div className="mt-8 space-y-4">
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}

        <section className="rounded-xl border p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-semibold">
              <Send className="size-5 text-[#229ED9]" aria-hidden /> Telegram
            </span>
            {status(Boolean(user.telegramId))}
          </div>
          {!user.telegramId && (
            <div className="mt-4 space-y-3">
              <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{t.auth.telegramHint}</p>
              {bot ? (
                <TelegramLogin bot={bot} authUrl={`/api/auth/telegram?lang=${lang}&next=${encodeURIComponent(here)}`} />
              ) : (
                <p className="text-sm text-muted-foreground">{t.auth.notConfigured}</p>
              )}
            </div>
          )}
        </section>

        <section className="rounded-xl border p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2 font-semibold">
              <GoogleButton.Logo /> Google
              {user.email && <span className="truncate text-sm font-normal text-muted-foreground">· {user.email}</span>}
            </span>
            {status(Boolean(user.googleSub))}
          </div>
          {!user.googleSub && google && (
            <div className="mt-4">
              <GoogleButton href={`/api/auth/google?lang=${lang}&link=1&next=${encodeURIComponent(here)}`} label={t.auth.googleLink} />
            </div>
          )}
        </section>

        <Link href={`/${lang}/buyurtmalar`} className="inline-block text-sm font-medium text-primary hover:underline">
          ← {t.auth.done}
        </Link>
      </div>
    </>
  );
}
