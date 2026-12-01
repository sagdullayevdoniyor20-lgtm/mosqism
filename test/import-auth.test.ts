import { beforeEach, describe, expect, it } from "vitest";
import { createHash, createHmac } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { importPriceList } from "@/app/actions/seller";
import { getSessionUserId } from "@/lib/session";
import { safeNext, verifyTelegramAuth } from "@/lib/telegram";
import { cookieJar, form, loginAs, newBuyer } from "./helpers";

beforeEach(() => cookieJar.clear());

describe("CSV prays-list import", () => {
  async function demoSeller() {
    const [row] = await db
      .select({ userId: s.users.id, sellerId: s.sellers.id })
      .from(s.sellers)
      .innerJoin(s.users, eq(s.sellers.userId, s.users.id))
      .limit(1);
    return row;
  }
  const csv = (text: string) => form({ file: new File([text], "prays.csv", { type: "text/csv" }) });

  it("OEM raqam bo'yicha bog'laydi: yangilash, yangi taklif, topilmadi, xato qator", async () => {
    const { userId, sellerId } = await demoSeller();
    await loginAs(userId);

    const [own] = await db
      .select({ id: s.offers.id, partNumber: s.parts.partNumber })
      .from(s.offers)
      .innerJoin(s.parts, eq(s.offers.partId, s.parts.id))
      .where(and(eq(s.offers.sellerId, sellerId), eq(s.offers.condition, "yangi")))
      .limit(1);
    const [other] = await db
      .select({ id: s.parts.id, partNumber: s.parts.partNumber })
      .from(s.parts)
      .where(sql`${s.parts.id} not in (select part_id from offers where seller_id = ${sellerId})`)
      .limit(1);

    // ";" ajratgich, BOM, kichik harfdagi raqam, narxda bo'shliq — Excel'dan kelgan fayldek
    const text = [
      "﻿part_number;price;stock;condition",
      `${own.partNumber.toLowerCase()};"123 000";7;yangi`,
      `${other.partNumber};55000;3;bu_a`,
      "NOMALUM-999;10000;1;yangi",
      `${other.partNumber};arzon;1;yangi`,
    ].join("\r\n");

    const res = await importPriceList(null, csv(text));
    expect(res).toEqual({ result: { updated: 1, created: 1, unmatched: 1, invalid: 1 } });

    const [updated] = await db.select().from(s.offers).where(eq(s.offers.id, own.id));
    expect(updated).toMatchObject({ price: 123000, stock: 7, active: true });
    const [created] = await db.select().from(s.offers).where(and(eq(s.offers.sellerId, sellerId), eq(s.offers.partId, other.id)));
    expect(created).toMatchObject({ price: 55000, stock: 3, condition: "bu_a" });
    const queue = await db.select().from(s.importRows).where(eq(s.importRows.sellerId, sellerId));
    expect(queue.map((q) => q.status)).toEqual(["boglanmadi"]);
  });

  it("sarlavhasiz fayl rad etiladi", async () => {
    await loginAs((await demoSeller()).userId);
    expect(await importPriceList(null, csv("nomi,narx\nkolodka,100000"))).toEqual({ error: "header" });
    expect(await importPriceList(null, csv("part_number,price"))).toEqual({ error: "empty" });
  });

  it("xaridor import qila olmaydi", async () => {
    await loginAs(await newBuyer());
    await expect(importPriceList(null, csv("part_number,price\nX,1000"))).rejects.toThrow("Forbidden");
  });
});

describe("sessiya", () => {
  it("imzosi buzilgan cookie qabul qilinmaydi", async () => {
    const id = await newBuyer();
    await loginAs(id);
    expect(await getSessionUserId()).toBe(id);
    const [, exp, sig] = cookieJar.get("sid")!.split(".");
    cookieJar.set("sid", `${id + 1}.${exp}.${sig}`);
    expect(await getSessionUserId()).toBeNull();
  });
});

describe("Telegram login tekshiruvi", () => {
  const token = "123456:TEST-TOKEN";
  function signed(data: Record<string, string | number>) {
    const check = Object.entries(data)
      .map(([k, v]) => `${k}=${v}`)
      .sort()
      .join("\n");
    const hash = createHmac("sha256", createHash("sha256").update(token).digest()).update(check).digest("hex");
    return new URLSearchParams({ ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])), hash });
  }
  const now = () => Math.floor(Date.now() / 1000);

  it("to'g'ri imzo qabul qilinadi", () => {
    const p = signed({ id: 777, first_name: "Doniyor", username: "test", auth_date: now() });
    expect(verifyTelegramAuth(p, token)).toMatchObject({ id: 777, first_name: "Doniyor", username: "test" });
  });

  it("o'zgartirilgan ma'lumot, boshqa token yoki eski sana rad etiladi", () => {
    const p = signed({ id: 777, first_name: "Doniyor", auth_date: now() });
    p.set("id", "778");
    expect(verifyTelegramAuth(p, token)).toBeNull();
    expect(verifyTelegramAuth(signed({ id: 1, auth_date: now() }), "boshqa:token")).toBeNull();
    expect(verifyTelegramAuth(signed({ id: 1, auth_date: now() - 2 * 86400 }), token)).toBeNull();
    expect(verifyTelegramAuth(new URLSearchParams({ id: "1" }), token)).toBeNull();
  });

  it("safeNext: faqat ichki yo'llar", () => {
    expect(safeNext("/uz/savat", "/uz")).toBe("/uz/savat");
    expect(safeNext("//evil.com", "/uz")).toBe("/uz");
    expect(safeNext("https://evil.com", "/uz")).toBe("/uz");
    expect(safeNext("/\\evil.com", "/uz")).toBe("/uz");
    expect(safeNext(null, "/uz")).toBe("/uz");
  });
});
