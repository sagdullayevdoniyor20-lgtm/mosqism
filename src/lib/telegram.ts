import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export type TelegramAuth = {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
};

/**
 * Telegram Login Widget ma'lumotini tekshirish.
 * https://core.telegram.org/widgets/login#checking-authorization
 */
export function verifyTelegramAuth(params: URLSearchParams, botToken: string): TelegramAuth | null {
  const hash = params.get("hash");
  if (!hash) return null;
  const allowed = ["id", "first_name", "last_name", "username", "photo_url", "auth_date"];
  const pairs = [...params.entries()].filter(([k]) => allowed.includes(k)).sort(([a], [b]) => a.localeCompare(b));
  const dataCheckString = pairs.map(([k, v]) => `${k}=${v}`).join("\n");
  const secretKey = createHash("sha256").update(botToken).digest();
  const expected = createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
  if (expected.length !== hash.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(hash))) return null;

  const authDate = Number(params.get("auth_date"));
  if (!authDate || Date.now() / 1000 - authDate > 86400) return null; // 1 kundan eski — rad
  const id = Number(params.get("id"));
  if (!Number.isSafeInteger(id)) return null;

  return {
    id,
    auth_date: authDate,
    first_name: params.get("first_name") ?? undefined,
    last_name: params.get("last_name") ?? undefined,
    username: params.get("username") ?? undefined,
    photo_url: params.get("photo_url") ?? undefined,
  };
}

/** Ichki yo'l ekanini tekshirish (open redirect'dan himoya). */
export function safeNext(next: string | null | undefined, fallback: string) {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : fallback;
}
