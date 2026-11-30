"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema as s } from "@/db";
import { createSession, destroySession } from "@/lib/session";
import { safeNext } from "@/lib/telegram";

const lang = (v: FormDataEntryValue | null) => (v === "ru" ? "ru" : "uz");


/**
 * FAQAT ishlab chiqish rejimi: Telegram bot ulanmaguncha sinov uchun
 * "Demo xaridor" sifatida kirish. Production'da ishlamaydi.
 */
export async function devLogin(formData: FormData) {
  if (process.env.NODE_ENV === "production") throw new Error("Not available");
  const l = lang(formData.get("lang"));
  const DEMO_NAME = "Demo xaridor";
  let [user] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.name, DEMO_NAME)).limit(1);
  if (!user) [user] = await db.insert(s.users).values({ name: DEMO_NAME }).returning({ id: s.users.id });
  await createSession(user.id);
  redirect(safeNext(String(formData.get("next") ?? ""), `/${l}`));
}

export async function logout(formData: FormData) {
  await destroySession();
  redirect(`/${lang(formData.get("lang"))}`);
}
