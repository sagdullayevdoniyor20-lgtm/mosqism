import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IBM_Plex_Mono, IBM_Plex_Sans, Oswald } from "next/font/google";
import { getDictionary, hasLocale, locales } from "@/i18n";
import { SiteHeader } from "@/components/site-header";
import { InstallPrompt, OfflineBanner, ServiceWorkerRegister } from "@/components/pwa";
import { siteUrl } from "@/lib/bot/api";
import "../globals.css";

const plex = IBM_Plex_Sans({ subsets: ["latin", "cyrillic"], weight: ["400", "500", "600", "700"], variable: "--font-sans" });
const oswald = Oswald({ subsets: ["latin", "cyrillic"], weight: ["600", "700"], variable: "--font-heading" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin", "cyrillic"], weight: ["500"], variable: "--font-mono" });

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return {
    metadataBase: new URL(siteUrl()),
    title: t.meta.title,
    description: t.meta.description,
    applicationName: "Mosqism",
    appleWebApp: { capable: true, title: "Mosqism", statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  themeColor: "#15191E",
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);

  return (
    <html lang={lang} className={`${plex.variable} ${oswald.variable} ${plexMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background">
        <OfflineBanner text={t.pwa.offline} />
        <SiteHeader lang={lang} t={t} />
        <main className="flex-1">{children}</main>
        <footer className="bg-steel px-4 py-6 text-center text-xs leading-relaxed text-[#C3CAD0]">
          <p className="font-heading text-lg font-bold text-white">mosqism</p>
          <p className="mt-1">{t.demo}</p>
          <p className="mt-2">
            <Link href={`/${lang}/maxfiylik`} className="underline underline-offset-2 hover:text-white">
              {t.footer.privacy}
            </Link>
          </p>
        </footer>
        <InstallPrompt t={t.pwa} />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
