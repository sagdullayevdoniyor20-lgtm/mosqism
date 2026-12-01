import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { sendMessage } from "@/lib/bot/api";
import { channelPosts } from "@/lib/bot/posts";

/**
 * Kanalga post: GET /api/telegram/post?key=BOT_POST_KEY&id=launch
 * Kanal — TELEGRAM_CHANNEL_ID (@username yoki -100…), bot kanalda admin bo'lishi kerak.
 * Kalit bo'lmasa — 404. Yuborilgach BOT_POST_KEY'ni o'chiring (takror yuborilmasin).
 */
export async function GET(request: NextRequest) {
  const expected = process.env.BOT_POST_KEY;
  const channel = process.env.TELEGRAM_CHANNEL_ID;
  if (!expected || expected.length < 16 || !channel) return new NextResponse(null, { status: 404 });
  const h = (s: string) => createHash("sha256").update(s).digest();
  if (!timingSafeEqual(h(request.nextUrl.searchParams.get("key") ?? ""), h(expected))) return new NextResponse(null, { status: 404 });

  const posts = channelPosts()[request.nextUrl.searchParams.get("id") ?? ""];
  if (!posts) return NextResponse.json({ error: "unknown post id" }, { status: 400 });

  const sent: (number | null)[] = [];
  for (const p of posts) {
    const res = await sendMessage(channel, p.text, p.buttons);
    sent.push((res as { message_id?: number } | null)?.message_id ?? null);
  }
  return NextResponse.json({ channel, sent });
}
