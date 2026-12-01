"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db, schema as s } from "@/db";
import { createSession, destroySession } from "@/lib/session";
import { BOT_LOGIN_PREFIX, BOT_LOGIN_TTL_MS, consumeLoginToken, createLoginToken } from "@/lib/bot-login";
import { safeNext } from "@/lib/telegram";

const lang = (v: FormDataEntryValue | null) => (v === "ru" ? "ru" : "uz");

const DEMO = {
  buyer: { name: "Demo xaridor", home: "" },
  seller: { name: "Demo sotuvchi", home: "/sotuvchi" },
  admin: { name: "Demo admin", home: "/admin" },
} as const;

/**
 * FAQAT ishlab chiqish rejimi: Telegram bot ulanmaguncha sinov uchun demo hisoblar
 * (xaridor / sotuvchi / admin) bilan kirish. Production'da ishlamaydi.
 * Sotuvchi va admin hisoblari seed'da yaratiladi.
 */
export async function devLogin(formData: FormData) {
  if (process.env.NODE_ENV === "production") throw new Error("Not available");
  const l = lang(formData.get("lang"));
  const roleKey = String(formData.get("role") ?? "buyer");
  const role = roleKey === "seller" || roleKey === "admin" ? roleKey : "buyer";
  const demo = DEMO[role];
  let [user] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.name, demo.name)).limit(1);
  if (!user) {
    if (role !== "buyer") redirect(`/${l}/kirish?error=seed`); // sotuvchi/admin — seed kerak
    [user] = await db.insert(s.users).values({ name: demo.name }).returning({ id: s.users.id });
  }
  await createSession(user.id);
  redirect(role === "buyer" ? safeNext(String(formData.get("next") ?? ""), `/${l}`) : `/${l}${demo.home}`);
}

export async function logout(formData: FormData) {
  await destroySession();
  redirect(`/${lang(formData.get("lang"))}`);
}

// ── Bot orqali kirish ────────────────────────────────────
const BOT_COOKIE = "bot_login";

/** Token yaratib, shu brauzerga cookie bilan bog'laydi; bot havolasini qaytaradi. */
export async function startBotLogin(): Promise<{ url: string } | null> {
  const bot = (process.env.TELEGRAM_BOT_USERNAME ?? process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME)?.replace(/^@/, "");
  if (!bot || !process.env.TELEGRAM_BOT_TOKEN) return null;
  const token = await createLoginToken();
  (await cookies()).set(BOT_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: BOT_LOGIN_TTL_MS / 1000,
  });
  return { url: `https://t.me/${bot}?start=${BOT_LOGIN_PREFIX}${token}` };
}

/** Sahifa har 2 soniyada so'raydi: bot tasdiqladimi? Tasdiqlangan bo'lsa — sessiya ochiladi. */
export async function checkBotLogin(): Promise<"ok" | "pending" | "expired"> {
  const store = await cookies();
  const token = store.get(BOT_COOKIE)?.value;
  if (!token) return "expired";
  const res = await consumeLoginToken(token);
  if (typeof res !== "number") {
    if (res === "expired") store.delete(BOT_COOKIE);
    return res;
  }
  store.delete(BOT_COOKIE);
  await createSession(res);
  return "ok";
}
