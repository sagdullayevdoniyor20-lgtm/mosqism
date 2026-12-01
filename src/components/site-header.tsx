import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, Search } from "lucide-react";
import type { Dictionary, Locale } from "@/i18n";
import { HeaderUser } from "@/components/header-user";

export function SiteHeader({ lang, t }: { lang: Locale; t: Dictionary }) {
  const other = lang === "uz" ? "ru" : "uz";
  return (
    <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:gap-3">
        <Link href={`/${lang}`} className="shrink-0" aria-label="Mosqism">
          <Image src="/logo.svg" alt="Mosqism" width={150} height={38} priority className="hidden sm:block" />
          <Image src="/logo-mark.svg" alt="Mosqism" width={36} height={36} priority className="sm:hidden" />
        </Link>
        <form action={`/${lang}/qidiruv`} role="search" className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            name="q"
            minLength={2}
            maxLength={80}
            aria-label={t.header.search}
            placeholder={t.header.search}
            className="h-10 w-full rounded-lg border bg-muted/40 pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </form>
        <Link
          href={`/${lang}/elon-berish`}
          aria-label={t.header.post}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary px-2.5 py-2 text-sm font-semibold text-primary-foreground hover:bg-[#EA580C]"
        >
          <Plus className="size-4" aria-hidden />
          <span className="hidden md:inline">{t.header.post}</span>
        </Link>
        <Link
          href={`/${other}`}
          className="shrink-0 rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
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
