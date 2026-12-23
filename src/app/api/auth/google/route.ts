import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { GOOGLE_COOKIE, GOOGLE_COOKIE_MAX_AGE, createGoogleAuthRequest, googleConfig } from "@/lib/google";

/**
 * Google orqali kirishni boshlash: ?lang=uz&next=/uz/savat (ulash uchun &link=1).
 * state + PKCE cookie'ga yoziladi, foydalanuvchi Google'ga yo'naltiriladi.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const lang = params.get("lang") === "ru" ? "ru" : "uz";
  const link = params.get("link") === "1";
  const cfg = googleConfig();
  if (!cfg) return NextResponse.redirect(new URL(`/${lang}/kirish?error=google`, request.url));

  const { url, cookie } = createGoogleAuthRequest({ lang, next: params.get("next") ?? `/${lang}`, link }, cfg.clientId);
  (await cookies()).set(GOOGLE_COOKIE, cookie, {
    httpOnly: true,
    sameSite: "lax", // Google'dan qaytish — yuqori darajadagi GET, lax cookie yuboriladi
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/google",
    maxAge: GOOGLE_COOKIE_MAX_AGE,
  });
  return NextResponse.redirect(url);
}
