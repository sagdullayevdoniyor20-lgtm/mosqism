"use server";

import { and, eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db, schema as s } from "@/db";
import { requireAdmin } from "@/lib/auth";

const toInt = (v: FormDataEntryValue | null) => {
  const n = Number(v);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
};

export async function setSellerVerified(formData: FormData) {
  await requireAdmin();
  const sellerId = toInt(formData.get("sellerId"));
  if (!sellerId) return;
  const verified = formData.get("verified") === "1";
  const [row] = await db.update(s.sellers).set({ verified }).where(eq(s.sellers.id, sellerId)).returning({ userId: s.sellers.userId });
  updateTag("admin");
  updateTag("offers");
  if (row?.userId) updateTag(`user-${row.userId}`);
}

/** Moslikni tasdiqlash yoki o'chirish. */
export async function reviewFitment(formData: FormData) {
  await requireAdmin();
  const partId = toInt(formData.get("partId"));
  const modId = toInt(formData.get("modId"));
  if (!partId || !modId) return;
  const where = and(eq(s.partFitments.partId, partId), eq(s.partFitments.modificationId, modId));
  if (formData.get("decision") === "approve") await db.update(s.partFitments).set({ verified: true }).where(where);
  else await db.delete(s.partFitments).where(where);
  updateTag("admin");
  updateTag("offers");
}

/** Bog'lanmagan import qatorini qismga bog'lash (taklif yaratadi) yoki o'tkazib yuborish. */
export async function resolveImportRow(formData: FormData) {
  await requireAdmin();
  const rowId = toInt(formData.get("rowId"));
  if (!rowId) return;
  const [row] = await db.select().from(s.importRows).where(eq(s.importRows.id, rowId));
  if (!row || row.status !== "boglanmadi") return;

  if (formData.get("decision") === "skip") {
    await db.update(s.importRows).set({ status: "otkazildi" }).where(eq(s.importRows.id, rowId));
  } else {
    const partId = toInt(formData.get("partId"));
    if (!partId) return;
    const [part] = await db.select({ id: s.parts.id }).from(s.parts).where(eq(s.parts.id, partId));
    if (!part) return;
    const raw = row.raw as { price: number; stock: number; condition: "yangi" | "bu_a" | "bu_b" | "bu_c" };
    await db.transaction(async (tx) => {
      await tx.insert(s.offers).values({ partId, sellerId: row.sellerId, price: raw.price, stock: raw.stock, condition: raw.condition });
      await tx.update(s.importRows).set({ status: "boglandi", matchedPartId: partId }).where(eq(s.importRows.id, rowId));
    });
    updateTag("offers");
    updateTag(`seller-${row.sellerId}`);
  }
  updateTag("admin");
}
