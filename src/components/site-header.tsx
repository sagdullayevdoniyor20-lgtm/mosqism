import { Suspense } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import type { Dictionary, Locale } from "@/i18n";
import { HeaderUser } from "@/components/header-user";

export function SiteHeader({ lang, t }: { lang: Locale; t: Dictionary }) {
  const other = lang === "uz" ? "ru" : "uz";
  return (
    <header className="sticky top-0 z-20 bg-steel text-white">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:gap-3">
        <Link
          href={`/${lang}`}
          className="flex shrink-0 items-center gap-2 font-heading text-2xl font-bold leading-none text-white sm:text-[28px]"
          aria-label="Mosqism"
        >
          <span className="inline-block h-7 w-3 bg-signal" aria-hidden />
          <span className="hidden sm:inline">mosqism</span>
        </Link>
        <form action={`/${lang}/qidiruv`} role="search" className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8D979F]" aria-hidden />
          <input
            type="search"
            name="q"
            minLength={2}
            maxLength={80}
            aria-label={t.header.search}
            placeholder={t.header.search}
            className="h-10 w-full rounded-md border border-[#4A535C] bg-white/5 pl-9 pr-3 text-sm text-white outline-none placeholder:text-[#8D979F] focus:border-signal"
          />
        </form>
        <Link
          href={`/${lang}/elon-berish`}
          aria-label={t.header.post}
          className="inline-flex shrink-0 items-center gap-1 rounded-md bg-signal px-2.5 py-2 text-sm font-semibold text-signal-foreground hover:bg-[#FFD633]"
        >
          <Plus className="size-4" aria-hidden />
          <span className="hidden md:inline">{t.header.post}</span>
        </Link>
        <Link
          href={`/${other}`}
          className="shrink-0 rounded-md border border-[#4A535C] px-2 py-1.5 text-sm font-medium text-[#D5DADD] hover:bg-white/10"
        >
          <span className="hidden sm:inline">{t.header.lang}</span>
          <span className="sm:hidden">{other.toUpperCase()}</span>
        </Link>
        <Suspense fallback={<div className="h-9 w-20" />}>
          <HeaderUser lang={lang} t={t} />
        </Suspense>
      </div>
    </header>
  );
}
