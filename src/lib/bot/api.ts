import "server-only";

/** Telegram Bot API — oddiy fetch (kutubxonasiz). Token bo'lmasa hech narsa yubormaydi. */
export async function tg<T = unknown>(method: string, body: Record<string, unknown>): Promise<T | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json()) as { ok: boolean; result?: T; description?: string };
    if (!data.ok) console.error(`[telegram] ${method}: ${data.description}`);
    return data.ok ? (data.result ?? null) : null;
  } catch (e) {
    // Xabarnoma yuborilmagani buyurtma yoki boshqa ishni buzmasligi kerak
    console.error(`[telegram] ${method}:`, e);
    return null;
  }
}

type Button = { text: string; url?: string; callback_data?: string };

export function sendMessage(chatId: number | string, text: string, buttons?: Button[][], replyTo?: number) {
  return tg("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    ...(buttons ? { reply_markup: { inline_keyboard: buttons } } : {}),
    ...(replyTo ? { reply_parameters: { message_id: replyTo, allow_sending_without_reply: true } } : {}),
  });
}

export function sendPhoto(chatId: number, photo: string, caption: string) {
  return tg("sendPhoto", { chat_id: chatId, photo, caption, parse_mode: "HTML" });
}

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Saytning ochiq manzili (havolalar uchun). */
export function siteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}
