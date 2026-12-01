"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { after } from "next/server";
import { db, schema as s } from "@/db";
import { requireSeller } from "@/lib/auth";
import { nextStatus, type ItemStatus } from "@/lib/seller";
import { notifyOrderStatus } from "@/lib/notify";

const ORDER: ItemStatus[] = ["yangi", "tasdiqlandi", "yigilmoqda", "yolda", "tayyor", "yetkazildi"];
const toInt = (v: FormDataEntryValue | null) => {
  const n = Number(v);
  return Number.isSafeInteger(n) ? n : null;
};

/** Buyurtmaning umumiy holati = sotuvchilar qismlaridan eng orqada qolgani. O'zgargan bo'lsa — yangi holat. */
async function recomputeOrder(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], orderId: number, byUserId: number) {
  const items = await tx.select({ status: s.orderItems.status }).from(s.orderItems).where(eq(s.orderItems.orderId, orderId));
  const live = items.map((i) => i.status).filter((st) => st !== "bekor");
  const status: ItemStatus = live.length === 0 ? "bekor" : live.reduce((a, b) => (ORDER.indexOf(a) <= ORDER.indexOf(b) ? a : b));
  const [order] = await tx.select({ status: s.orders.status, userId: s.orders.userId, paymentStatus: s.orders.paymentStatus }).from(s.orders).where(eq(s.orders.id, orderId));
  if (order.status !== status) {
    await tx
      .update(s.orders)
      .set({ status, paymentStatus: status === "bekor" && order.paymentStatus === "tolandi" ? "qaytarildi" : order.paymentStatus })
      .where(eq(s.orders.id, orderId));
    await tx.insert(s.orderStatusLog).values({ orderId, status, byUserId });
    return { buyerId: order.userId, changedTo: status };
  }
  return { buyerId: order.userId, changedTo: null };
}

/** Sotuvchi o'z qismlarini keyingi holatga o'tkazadi yoki bekor qiladi. */
export async function advanceOrderItems(formData: FormData) {
  const { userId, sellerId } = await requireSeller();
  const orderId = toInt(formData.get("orderId"));
  const cancel = formData.get("cancel") === "1";
  if (!orderId) return;

  const result = await db.transaction(async (tx) => {
    const [order] = await tx.select({ delivery: s.orders.delivery }).from(s.orders).where(eq(s.orders.id, orderId));
    if (!order) return null;
    const items = await tx
      .select({ id: s.orderItems.id, status: s.orderItems.status, offerId: s.orderItems.offerId, qty: s.orderItems.qty })
      .from(s.orderItems)
      .where(and(eq(s.orderItems.orderId, orderId), eq(s.orderItems.sellerId, sellerId)));
    const open = items.filter((i) => i.status !== "bekor" && i.status !== "yetkazildi");
    if (open.length === 0) return null;

    if (cancel) {
      for (const it of open) {
        await tx.update(s.offers).set({ stock: sql`${s.offers.stock} + ${it.qty}` }).where(eq(s.offers.id, it.offerId));
      }
      await tx.update(s.orderItems).set({ status: "bekor" }).where(inArray(s.orderItems.id, open.map((i) => i.id)));
    } else {
      // Bir sotuvchining qismlari bir xil holatda yuradi
      const to = nextStatus(open[0].status, order.delivery);
      if (!to) return null;
      await tx.update(s.orderItems).set({ status: to }).where(inArray(s.orderItems.id, open.map((i) => i.id)));
    }
    return recomputeOrder(tx, orderId, userId);
  });

  updateTag(`seller-${sellerId}`);
  if (result) updateTag(`orders-${result.buyerId}`);
  if (cancel) updateTag("offers");
  const changedTo = result?.changedTo;
  if (changedTo) after(() => notifyOrderStatus(orderId, changedTo));
}

async function ownOffer(sellerId: number, offerId: number | null) {
  if (!offerId) return false;
  const [o] = await db.select({ id: s.offers.id }).from(s.offers).where(and(eq(s.offers.id, offerId), eq(s.offers.sellerId, sellerId)));
  return Boolean(o);
}

export type OfferState = { ok: boolean; at: number } | null;

export async function updateOffer(_prev: OfferState, formData: FormData): Promise<OfferState> {
  const { sellerId } = await requireSeller();
  const offerId = toInt(formData.get("offerId"));
  const price = toInt(formData.get("price"));
  const stock = toInt(formData.get("stock"));
  if (!(await ownOffer(sellerId, offerId)) || !price || price < 1000 || price > 100_000_000 || stock === null || stock < 0 || stock > 10_000)
    return { ok: false, at: Date.now() };
  await db.update(s.offers).set({ price, stock }).where(eq(s.offers.id, offerId!));
  updateTag(`seller-${sellerId}`);
  updateTag("offers");
  return { ok: true, at: Date.now() };
}

export async function toggleOffer(formData: FormData) {
  const { sellerId } = await requireSeller();
  const offerId = toInt(formData.get("offerId"));
  if (!(await ownOffer(sellerId, offerId))) return;
  await db.update(s.offers).set({ active: sql`not ${s.offers.active}` }).where(eq(s.offers.id, offerId!));
  updateTag(`seller-${sellerId}`);
  updateTag("offers");
}

/** TOP: 7 kun. MVP'da bepul (price 0). */
export async function promoteOffer(formData: FormData) {
  const { sellerId } = await requireSeller();
  const offerId = toInt(formData.get("offerId"));
  if (!(await ownOffer(sellerId, offerId))) return;
  const now = new Date();
  await db.insert(s.promotions).values({ offerId: offerId!, type: "top", startsAt: now, endsAt: new Date(now.getTime() + 7 * 864e5), price: 0 });
  updateTag(`seller-${sellerId}`);
  updateTag("offers");
}

// ── CSV import ───────────────────────────────────────────

export type ImportState =
  | { error: "file" | "header" | "empty" }
  | { result: { updated: number; created: number; unmatched: number; invalid: number } }
  | null;

function splitLine(line: string, sep: string) {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (const ch of line) {
    if (ch === '"') q = !q;
    else if (ch === sep && !q) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

const CONDITIONS = ["yangi", "bu_a", "bu_b", "bu_c"] as const;

export async function importPriceList(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const { sellerId } = await requireSeller();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > 1_000_000) return { error: "file" };

  const text = (await file.text()).replace(/^﻿/, "");
  const lines = text.split(/\r?\n/).filter((l) => l.trim()).slice(0, 2001);
  if (lines.length < 2) return { error: "empty" };
  const sep = (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  const header = splitLine(lines[0], sep).map((h) => h.toLowerCase());
  const col = (name: string) => header.indexOf(name);
  const [iNum, iPrice, iStock, iCond] = [col("part_number"), col("price"), col("stock"), col("condition")];
  if (iNum < 0 || iPrice < 0) return { error: "header" };

  const result = { updated: 0, created: 0, unmatched: 0, invalid: 0 };
  for (const line of lines.slice(1)) {
    const cells = splitLine(line, sep);
    const partNumber = cells[iNum]?.trim();
    const price = Number(cells[iPrice]?.replace(/[\s']/g, ""));
    const stock = iStock >= 0 ? Number(cells[iStock] || 0) : 0;
    const condRaw = (iCond >= 0 ? cells[iCond] : "")?.trim().toLowerCase() || "yangi";
    const condition = (CONDITIONS as readonly string[]).includes(condRaw) ? (condRaw as (typeof CONDITIONS)[number]) : null;
    if (!partNumber || !Number.isInteger(price) || price < 1000 || !Number.isInteger(stock) || stock < 0 || !condition) {
      result.invalid++;
      continue;
    }
    const [part] = await db
      .select({ id: s.parts.id })
      .from(s.parts)
      .where(sql`lower(${s.parts.partNumber}) = ${partNumber.toLowerCase()}`)
      .limit(1);
    if (!part) {
      await db.insert(s.importRows).values({ sellerId, raw: { partNumber, price, stock, condition }, status: "boglanmadi" });
      result.unmatched++;
      continue;
    }
    const [existing] = await db
      .select({ id: s.offers.id })
      .from(s.offers)
      .where(and(eq(s.offers.sellerId, sellerId), eq(s.offers.partId, part.id), eq(s.offers.condition, condition)));
    if (existing) {
      await db.update(s.offers).set({ price, stock, active: true }).where(eq(s.offers.id, existing.id));
      result.updated++;
    } else {
      await db.insert(s.offers).values({ sellerId, partId: part.id, price, stock, condition });
      result.created++;
    }
  }
  updateTag(`seller-${sellerId}`);
  updateTag("offers");
  updateTag("admin");
  return { result };
}
