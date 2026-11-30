import { NextResponse, type NextRequest } from "next/server";
import { verifyTelegramAuth, safeNext } from "@/lib/telegram";
import { upsertTelegramUser } from "@/lib/users";
import { createSession } from "@/lib/session";

/** Telegram Login Widget (data-auth-url) shu yerga qaytaradi. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const lang = params.get("lang") === "ru" ? "ru" : "uz";
  const next = safeNext(params.get("next"), `/${lang}`);
  const token = process.env.TELEGRAM_BOT_TOKEN;

  const tg = token ? verifyTelegramAuth(params, token) : null;
  if (!tg) return NextResponse.redirect(new URL(`/${lang}/kirish?error=telegram`, request.url));

  const userId = await upsertTelegramUser(tg);
  await createSession(userId);
  return NextResponse.redirect(new URL(next, request.url));
}
