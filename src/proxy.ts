import { NextResponse, type NextRequest } from "next/server";

const locales = ["uz", "ru"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) return;

  // Avval cookie, keyin brauzer tili (ru bo'lsa), aks holda uz
  const saved = request.cookies.get("lang")?.value;
  const accept = request.headers.get("accept-language") ?? "";
  const lang = saved && locales.includes(saved) ? saved : accept.toLowerCase().startsWith("ru") ? "ru" : "uz";

  request.nextUrl.pathname = `/${lang}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
