import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getUserById } from "@/lib/users";

const COOKIE = "sid";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 kun

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET .env.local da kamida 32 belgi bo'lishi kerak");
  return s;
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

/** Sessiyani o'rnatish — faqat Server Action yoki Route Handler ichida. */
export async function createSession(userId: number) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = `${userId}.${exp}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

/** Cookie'dagi sessiyani tekshiradi; to'g'ri bo'lsa userId qaytaradi. */
export async function getSessionUserId(): Promise<number | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [id, exp, sig] = raw.split(".");
  if (!id || !exp || !sig) return null;
  const expected = Buffer.from(sign(`${id}.${exp}`));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  await connection(); // Date.now — faqat so'rov vaqtida hisoblanadi (prerender'da emas)
  if (Number(exp) < Date.now() / 1000) return null;
  return Number(id);
}

export async function getCurrentUser() {
  const id = await getSessionUserId();
  return id ? getUserById(id) : null;
}

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
