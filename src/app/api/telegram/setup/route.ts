import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { setupBot } from "@/lib/bot/setup";

/**
 * Botni ulash (deploy'dan keyin bir marta): GET /api/telegram/setup?key=...
 * key = BOT_SETUP_KEY env. Ishlatib bo'lgach BOT_SETUP_KEY'ni o'chirib qo'ying — manzil 404 bo'ladi.
 * Muqobil: lokal `npm run bot:setup`.
 */
export async function GET(request: NextRequest) {
  const expected = process.env.BOT_SETUP_KEY;
  if (!expected || expected.length < 16) return new NextResponse(null, { status: 404 });
  const h = (s: string) => createHash("sha256").update(s).digest();
  if (!timingSafeEqual(h(request.nextUrl.searchParams.get("key") ?? ""), h(expected))) return new NextResponse(null, { status: 404 });
  try {
    return NextResponse.json(await setupBot());
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
