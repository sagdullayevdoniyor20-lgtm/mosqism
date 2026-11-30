import "server-only";
import { cookies } from "next/headers";

/** Savat cookie'da: { offerId: qty }. Mehmon ham ishlata oladi; buyurtmada bazadan qayta tekshiriladi. */
export type Cart = Record<number, number>;

const COOKIE = "cart";
const MAX_LINES = 30;
export const MAX_QTY = 20;

export async function readCart(): Promise<Cart> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const cart: Cart = {};
    for (const [k, v] of Object.entries(parsed)) {
      const id = Number(k);
      const qty = Number(v);
      if (Number.isSafeInteger(id) && id > 0 && Number.isInteger(qty) && qty > 0) cart[id] = Math.min(qty, MAX_QTY);
    }
    return cart;
  } catch {
    return {};
  }
}

/** Faqat Server Action ichida. */
export async function writeCart(cart: Cart) {
  const entries = Object.entries(cart).filter(([, q]) => q > 0).slice(0, MAX_LINES);
  const store = await cookies();
  if (entries.length === 0) {
    store.delete(COOKIE);
    return;
  }
  store.set(COOKIE, JSON.stringify(Object.fromEntries(entries)), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export const cartCount = (cart: Cart) => Object.values(cart).reduce((a, b) => a + b, 0);
