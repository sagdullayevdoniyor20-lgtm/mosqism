"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema as s } from "@/db";
import { createSession, destroySession } from "@/lib/session";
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
