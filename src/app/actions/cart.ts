"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { db, schema as s } from "@/db";
import { MAX_QTY, readCart, writeCart } from "@/lib/cart";

export type CartActionState = { ok: boolean; at: number } | null;

const toId = (v: FormDataEntryValue | null) => {
  const n = Number(v);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
};

/** Taklifni savatga qo'shish (+1). */
export async function addToCart(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  const offerId = toId(formData.get("offerId"));
  if (!offerId) return { ok: false, at: Date.now() };
  const [offer] = await db
    .select({ stock: s.offers.stock })
    .from(s.offers)
    .innerJoin(s.sellers, eq(s.offers.sellerId, s.sellers.id))
    // Namuna (demo) e'lonlar sotilmaydi
    .where(and(eq(s.offers.id, offerId), eq(s.offers.active, true), eq(s.sellers.demo, false)));
  if (!offer || offer.stock < 1) return { ok: false, at: Date.now() };

  const cart = await readCart();
  cart[offerId] = Math.min((cart[offerId] ?? 0) + 1, offer.stock, MAX_QTY);
  await writeCart(cart);
  refresh();
  return { ok: true, at: Date.now() };
}

/** Miqdorni o'zgartirish; 0 — o'chirish. */
export async function setCartQty(formData: FormData) {
  const offerId = toId(formData.get("offerId"));
  const qty = Number(formData.get("qty"));
  if (!offerId || !Number.isInteger(qty)) return;
  const cart = await readCart();
  if (qty <= 0) delete cart[offerId];
  else cart[offerId] = Math.min(qty, MAX_QTY);
  await writeCart(cart);
}
