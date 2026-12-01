import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { handleUpdate, type Update } from "@/lib/bot/handle-update";

/**
 * Telegram bot webhook. Ulash: npm run bot:setup (setWebhook + secret_token).
 * Telegram har so'rovda X-Telegram-Bot-Api-Secret-Token yuboradi — boshqalar bu manzilga yoza olmaydi.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || !process.env.TELEGRAM_BOT_TOKEN) return new NextResponse(null, { status: 404 });

  const given = Buffer.from(request.headers.get("x-telegram-bot-api-secret-token") ?? "");
  const expected = Buffer.from(secret);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return new NextResponse(null, { status: 401 });

  let update: Update;
  try {
    update = await request.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  try {
    await handleUpdate(update);
  } catch (e) {
    // 200 qaytaramiz: aks holda Telegram shu update'ni qayta-qayta yuboradi
    console.error("[telegram] update", update.update_id, e);
  }
  return NextResponse.json({ ok: true });
}
