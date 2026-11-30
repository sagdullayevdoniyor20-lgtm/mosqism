import Link from "next/link";
import Image from "next/image";
import { Search } from "lucide-react";
import type { Dictionary, Locale } from "@/i18n";

export function SiteHeader({ lang, t }: { lang: Locale; t: Dictionary }) {
  const other = lang === "uz" ? "ru" : "uz";
  return (
    <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Link href={`/${lang}`} className="shrink-0" aria-label="Mosqism">
          <Image src="/logo.svg" alt="Mosqism" width={150} height={38} priority />
        </Link>
        <label className="relative hidden flex-1 sm:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            placeholder={t.header.search}
            className="h-10 w-full rounded-lg border bg-muted/40 pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>
        <Link
          href={`/${other}`}
          className="ml-auto shrink-0 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground sm:ml-0"
        >
          {t.header.lang}
        </Link>
      </div>
    </header>
  );
}
