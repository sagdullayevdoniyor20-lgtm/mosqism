import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Manrope } from "next/font/google";
import { getDictionary, hasLocale, locales } from "@/i18n";
import { SiteHeader } from "@/components/site-header";
import { InstallPrompt, OfflineBanner, ServiceWorkerRegister } from "@/components/pwa";
import "../globals.css";

const manrope = Manrope({ subsets: ["latin", "cyrillic"], variable: "--font-sans" });

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return {
    title: t.meta.title,
    description: t.meta.description,
    applicationName: "Mosqism",
    appleWebApp: { capable: true, title: "Mosqism", statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  themeColor: "#1F2937",
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);

  return (
    <html lang={lang} className={`${manrope.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background">
        <OfflineBanner text={t.pwa.offline} />
        <SiteHeader lang={lang} t={t} />
        <main className="flex-1">{children}</main>
        <footer className="border-t py-6 text-center text-xs text-muted-foreground">
          © Mosqism · {t.demo}
        </footer>
        <InstallPrompt t={t.pwa} />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
