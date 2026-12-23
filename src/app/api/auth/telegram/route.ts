import { NextResponse, type NextRequest } from "next/server";
import { verifyTelegramAuth, safeNext } from "@/lib/telegram";
import { linkTelegram, upsertTelegramUser } from "@/lib/users";
import { createSession, getSessionUserId } from "@/lib/session";

/**
 * Telegram Login Widget (data-auth-url) shu yerga qaytaradi.
 * Foydalanuvchi allaqachon kirgan bo'lsa (masalan Google bilan) — Telegram uning hisobiga ulanadi.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const lang = params.get("lang") === "ru" ? "ru" : "uz";
  const next = safeNext(params.get("next"), `/${lang}`);
  const token = process.env.TELEGRAM_BOT_TOKEN;

  const tg = token ? verifyTelegramAuth(params, token) : null;
  const current = await getSessionUserId();
  if (!tg) return NextResponse.redirect(new URL(`/${lang}/kirish?${current ? "link=1&" : ""}error=telegram`, request.url));

  if (current) {
    if ((await linkTelegram(current, tg)) === "taken") {
      return NextResponse.redirect(new URL(`/${lang}/kirish?link=1&error=telegram_taken`, request.url));
    }
    return NextResponse.redirect(new URL(next, request.url));
  }

  const userId = await upsertTelegramUser(tg);
  await createSession(userId);
  return NextResponse.redirect(new URL(next, request.url));
}
