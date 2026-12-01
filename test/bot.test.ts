import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { and, eq, gte } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handleUpdate, type Update } from "@/lib/bot/handle-update";
import { placeOrder } from "@/app/actions/order";
import { advanceOrderItems } from "@/app/actions/seller";
import { afterQueue, cookieJar, expectRedirect, form, loginAs, runAfter, setCart } from "./helpers";

type Call = { method: string; body: Record<string, unknown> };
let calls: Call[] = [];
const sent = (chatId: number) => calls.filter((c) => c.body.chat_id === chatId);
const lastText = (chatId: number) => String(sent(chatId).at(-1)?.body.text ?? sent(chatId).at(-1)?.body.caption ?? "");

const BUYER_TG = 9001;
const SELLER_TG = 5001;
let sellerId: number;
let updateId = 1;

const msg = (from: number, text: string, extra: Record<string, unknown> = {}): Update => ({
  update_id: updateId++,
  message: { message_id: updateId, from: { id: from, first_name: "Ali", language_code: "uz" }, chat: { id: from, type: "private" }, text, ...extra },
});

beforeAll(async () => {
  process.env.TELEGRAM_BOT_TOKEN = "123:TEST";
  process.env.NEXT_PUBLIC_SITE_URL = "https://mosqism.test";
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
    calls.push({ method: url.split("/").at(-1)!, body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ ok: true, result: { message_id: 1 } }));
  });
  // Demo sotuvchi Telegram'ga ulangan va tasdiqlangan
  const [row] = await db.select({ userId: s.sellers.userId, id: s.sellers.id }).from(s.sellers).where(eq(s.sellers.id, 1));
  sellerId = row.id;
  await db.update(s.users).set({ telegramId: SELLER_TG }).where(eq(s.users.id, row.userId!));
  await db.update(s.sellers).set({ verified: true }).where(eq(s.sellers.id, sellerId));
});
afterAll(() => vi.unstubAllGlobals());
beforeEach(() => {
  calls = [];
  cookieJar.clear();
  afterQueue.length = 0;
});

describe("Telegram bot", () => {
  it("/start — foydalanuvchini yaratadi va salomlashadi", async () => {
    await handleUpdate(msg(BUYER_TG, "/start"));
    const [u] = await db.select().from(s.users).where(eq(s.users.telegramId, BUYER_TG));
    expect(u.name).toBe("Ali");
    expect(lastText(BUYER_TG)).toContain("Mosqism");
    expect(JSON.stringify(sent(BUYER_TG)[0].body.reply_markup)).toContain("https://mosqism.test/uz");
  });

  it("guruh chatlari va botlar e'tiborsiz qoldiriladi", async () => {
    await handleUpdate({ update_id: 1, message: { message_id: 1, from: { id: 1 }, chat: { id: -100, type: "group" }, text: "kolodka" } });
    await handleUpdate({ update_id: 2, message: { message_id: 1, from: { id: 2, is_bot: true }, chat: { id: 2, type: "private" }, text: "kolodka" } });
    expect(calls).toEqual([]);
  });

  it("qism nomi → saytdan topilgan variantlar havolalar bilan (imlo xatosi bilan ham)", async () => {
    await handleUpdate(msg(BUYER_TG, "kalodka"));
    const text = lastText(BUYER_TG);
    expect(text).toMatch(/^Topildi: \d ta/);
    expect(text).toContain('href="https://mosqism.test/uz/qism/');
    expect(text.toLowerCase()).toContain("kolodka");
  });

  it("rus tilidagi foydalanuvchiga — ruscha javob va /ru havolalar", async () => {
    const u = msg(BUYER_TG, "амортизатор");
    u.message!.from!.language_code = "ru";
    await handleUpdate(u);
    expect(lastText(BUYER_TG)).toMatch(/^(Найдено|В каталоге не нашлось)/);
  });

  it("HTML maxsus belgilar escape qilinadi", async () => {
    await handleUpdate(msg(BUYER_TG, "<b>zzqqxx</b>"));
    // topilmadi → so'rov tugmasi; matnda xom teg yo'q
    expect(lastText(BUYER_TG)).not.toContain("<b>zz");
  });

  it("topilmadi → 'Topib bering' → so'rov do'konga boradi → do'kon reply qiladi → javob xaridorga", async () => {
    const userMsg = msg(BUYER_TG, "Damas 2015 orqa chiroq oynasi");
    await handleUpdate(userMsg);
    expect(lastText(BUYER_TG)).toContain("Do'konlarga so'rov");
    const botReply = sent(BUYER_TG).at(-1)!;
    expect(JSON.stringify(botReply.body.reply_markup)).toContain('"callback_data":"req"');

    // Tugma bosildi: Telegram tugma ostidagi xabarni va u javob bergan asl xabarni yuboradi
    calls = [];
    await handleUpdate({
      update_id: updateId++,
      callback_query: {
        id: "cb1",
        from: { id: BUYER_TG, first_name: "Ali" },
        data: "req",
        message: { message_id: 77, chat: { id: BUYER_TG, type: "private" }, text: "...", reply_to_message: userMsg.message },
      },
    });
    expect(calls.map((c) => c.method)).toEqual(expect.arrayContaining(["answerCallbackQuery", "editMessageReplyMarkup"]));
    const [req] = await db.select().from(s.partRequests).orderBy(s.partRequests.id).limit(1);
    expect(req).toMatchObject({ text: "Damas 2015 orqa chiroq oynasi", status: "ochiq" });
    const toSeller = lastText(SELLER_TG);
    expect(toSeller).toContain(`So'rov #${req.id}`);
    expect(lastText(BUYER_TG)).toContain(`So'rov #${req.id} 1 ta do'konga`);

    // Do'kon bot xabariga reply qiladi
    calls = [];
    await handleUpdate(
      msg(SELLER_TG, "Bor, 85 000 so'm. Bugun olib ketsa bo'ladi", {
        reply_to_message: { message_id: 5, from: { id: 123, is_bot: true }, chat: { id: SELLER_TG, type: "private" }, text: toSeller.replace(/<[^>]+>/g, "") },
      }),
    );
    const answer = lastText(BUYER_TG);
    expect(answer).toContain(`so'rov #${req.id} javobi`);
    expect(answer).toContain("85 000");
    expect(answer).toContain("📞");
    expect(lastText(SELLER_TG)).toContain("yuborildi");
    const [after] = await db.select({ status: s.partRequests.status }).from(s.partRequests).where(eq(s.partRequests.id, req.id));
    expect(after.status).toBe("javob_berildi");
  });

  it("rasm yuborilsa — darhol so'rov (rasm bilan) do'konlarga", async () => {
    await handleUpdate(msg(BUYER_TG, "", { text: undefined, caption: "shu qism kerak", photo: [{ file_id: "small", width: 90 }, { file_id: "big", width: 800 }] }));
    const toSeller = sent(SELLER_TG).at(-1)!;
    expect(toSeller.method).toBe("sendPhoto");
    expect(toSeller.body.photo).toBe("big");
  });

  it("kuniga 5 tadan ortiq so'rov qabul qilinmaydi", async () => {
    const [u] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.telegramId, BUYER_TG));
    const today = await db.select().from(s.partRequests).where(and(eq(s.partRequests.userId, u.id), gte(s.partRequests.createdAt, new Date(Date.now() - 864e5))));
    for (let i = today.length; i < 5; i++) await db.insert(s.partRequests).values({ userId: u.id, text: `test ${i}` });
    await handleUpdate(msg(BUYER_TG, "/start"));
    calls = [];
    await handleUpdate(msg(BUYER_TG, "", { text: undefined, caption: "yana", photo: [{ file_id: "p", width: 100 }] }));
    expect(lastText(BUYER_TG)).toContain("chegarasi");
    expect(sent(SELLER_TG)).toEqual([]);
  });
});

describe("buyurtma xabarnomalari", () => {
  it("yangi buyurtma → sotuvchiga; holat o'zgarsa → xaridorga", async () => {
    const [buyer] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.telegramId, BUYER_TG));
    const [offer] = await db
      .select({ id: s.offers.id })
      .from(s.offers)
      .where(and(eq(s.offers.sellerId, sellerId), eq(s.offers.active, true), gte(s.offers.stock, 1)))
      .limit(1);
    await loginAs(buyer.id);
    setCart({ [offer.id]: 1 });
    const url = await expectRedirect(placeOrder(null, form({ lang: "uz", phone: "901234567", delivery: "olib_ketish", payment: "naqd" })));
    const orderId = Number(url.match(/buyurtmalar\/(\d+)/)![1]);

    expect(calls).toEqual([]); // javobdan keyin (after) yuboriladi
    await runAfter();
    expect(lastText(SELLER_TG)).toContain(`Yangi buyurtma #${orderId}`);

    // Sotuvchi tasdiqlaydi → xaridorga "Tasdiqlandi"
    const [seller] = await db.select({ userId: s.sellers.userId }).from(s.sellers).where(eq(s.sellers.id, sellerId));
    cookieJar.clear();
    await loginAs(seller.userId!);
    await advanceOrderItems(form({ orderId }));
    await runAfter();
    expect(lastText(BUYER_TG)).toContain(`#${orderId}</b>: Tasdiqlandi`);
  });

  it("token bo'lmasa — hech narsa yuborilmaydi, xato ham yo'q", async () => {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    delete process.env.TELEGRAM_BOT_TOKEN;
    await handleUpdate(msg(BUYER_TG, "kolodka"));
    process.env.TELEGRAM_BOT_TOKEN = token;
    expect(calls).toEqual([]);
  });
});

describe("bot orqali kirish", () => {
  it("sayt token beradi → bot /start → '✅ Kirish' → sayt sessiya ochadi (bir marta)", async () => {
    const { startBotLogin, checkBotLogin } = await import("@/app/actions/auth");
    const { getSessionUserId } = await import("@/lib/session");
    process.env.TELEGRAM_BOT_USERNAME = "@mosqismbot";

    const res = await startBotLogin();
    expect(res?.url).toMatch(/^https:\/\/t\.me\/mosqismbot\?start=login_[A-Za-z0-9_-]{32}$/);
    const token = res!.url.split("login_")[1];
    expect(await checkBotLogin()).toBe("pending");

    await handleUpdate(msg(BUYER_TG, `/start login_${token}`));
    const confirm = sent(BUYER_TG).at(-1)!;
    expect(JSON.stringify(confirm.body.reply_markup)).toContain(`login:${token}`);
    expect(await checkBotLogin()).toBe("pending"); // /start o'zi kiritmaydi — tugma kerak

    await handleUpdate({
      update_id: updateId++,
      callback_query: { id: "cb-login", from: { id: BUYER_TG, first_name: "Ali" }, data: `login:${token}`, message: { message_id: 9, chat: { id: BUYER_TG, type: "private" } } },
    });
    expect(calls.some((c) => c.method === "editMessageText" && String(c.body.text).includes("tasdiqlandi"))).toBe(true);

    expect(await checkBotLogin()).toBe("ok");
    const [u] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.telegramId, BUYER_TG));
    expect(await getSessionUserId()).toBe(u.id);
    expect(await checkBotLogin()).toBe("expired"); // token ikkinchi marta ishlamaydi
  });

  it("boshqa brauzer (cookie'siz) yoki eskirgan token bilan kirib bo'lmaydi", async () => {
    const { startBotLogin, checkBotLogin } = await import("@/app/actions/auth");
    process.env.TELEGRAM_BOT_USERNAME = "mosqismbot";
    const token = (await startBotLogin())!.url.split("login_")[1];
    // Token eskirdi (6 daqiqa oldin yaratilgan)
    const { hashToken } = await import("@/lib/bot-login");
    await db.update(s.loginTokens).set({ createdAt: new Date(Date.now() - 6 * 60_000) }).where(eq(s.loginTokens.tokenHash, hashToken(token)));
    await handleUpdate({
      update_id: updateId++,
      callback_query: { id: "cb-old", from: { id: BUYER_TG }, data: `login:${token}`, message: { message_id: 10, chat: { id: BUYER_TG, type: "private" } } },
    });
    expect(calls.some((c) => c.method === "answerCallbackQuery" && String(c.body.text).includes("eskirgan"))).toBe(true);
    expect(await checkBotLogin()).toBe("expired");
    cookieJar.clear();
    expect(await checkBotLogin()).toBe("expired");
  });
});
