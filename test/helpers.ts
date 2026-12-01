import { expect } from "vitest";
import { eq } from "drizzle-orm";

export const cookieJar = new Map<string, string>();
export const afterQueue: (() => unknown)[] = [];

/** after() bilan rejalashtirilgan ishlarni bajarish (xabarnomalar). */
export async function runAfter() {
  while (afterQueue.length) await afterQueue.shift()!();
}

export class RedirectError extends Error {
  constructor(public url: string) {
    super(`redirect: ${url}`);
  }
}

/** redirect() chaqirilishini kutadi va manzilni qaytaradi. */
export async function expectRedirect(p: Promise<unknown>): Promise<string> {
  const e = await p.then(
    () => null,
    (err: unknown) => err,
  );
  expect(e).toBeInstanceOf(RedirectError);
  return (e as RedirectError).url;
}

export function form(data: Record<string, string | number | Blob>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.set(k, v instanceof Blob ? v : String(v));
  return fd;
}

/** Haqiqiy createSession orqali kirish (imzolangan cookie). */
export async function loginAs(userId: number) {
  const { createSession } = await import("@/lib/session");
  await createSession(userId);
}

export async function newBuyer(name = "Test xaridor") {
  const { db, schema: s } = await import("@/db");
  const [u] = await db.insert(s.users).values({ name, role: "buyer" }).returning({ id: s.users.id });
  return u.id;
}

export function setCart(cart: Record<number, number>) {
  cookieJar.set("cart", JSON.stringify(cart));
}

export async function offerStock(offerId: number) {
  const { db, schema: s } = await import("@/db");
  const [o] = await db.select({ stock: s.offers.stock }).from(s.offers).where(eq(s.offers.id, offerId));
  return o.stock;
}
