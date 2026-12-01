import "server-only";
import { and, count, eq, gte, isNotNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { searchParts } from "@/lib/queries";
import { upsertTelegramUser } from "@/lib/users";
import { fmtPrice } from "@/lib/format";
import { esc, sendMessage, sendPhoto, siteUrl, tg } from "./api";
import { BOT_LOGIN_PREFIX, confirmLoginToken } from "@/lib/bot-login";
import { botTexts, type BotLang } from "./texts";

// Telegram Update'ning bizga kerakli qismi
type From = { id: number; is_bot?: boolean; first_name?: string; last_name?: string; username?: string; language_code?: string };
type Message = {
  message_id: number;
  from?: From;
  chat: { id: number; type: string };
  text?: string;
  caption?: string;
  photo?: { file_id: string; width: number }[];
  reply_to_message?: Message;
};
export type Update = {
  update_id: number;
  message?: Message;
  callback_query?: { id: string; from: From; data?: string; message?: Message };
};

const DAILY_REQUEST_LIMIT = 5;
const langOf = (f: From): BotLang => (f.language_code?.startsWith("ru") ? "ru" : "uz");
// Do'konga yuborilgan so'rov matnida: "So'rov #12" — reply qilinganda shu raqam bo'yicha topamiz
const REQUEST_REF = /(?:So'rov|Запрос) #(\d+)/;

export async function handleUpdate(update: Update) {
  if (update.callback_query) return handleCallback(update.callback_query);
  const msg = update.message;
  if (!msg?.from || msg.from.is_bot || msg.chat.type !== "private") return;

  const l = langOf(msg.from);
  const t = botTexts[l];
  const chatId = msg.chat.id;
  const text = (msg.text ?? msg.caption ?? "").trim();
  const photo = msg.photo?.at(-1)?.file_id; // eng katta o'lcham

  // Saytdan "Bot orqali kirish": /start login_<token> → tasdiqlash tugmasi
  const loginToken = text.match(new RegExp(`^/start ${BOT_LOGIN_PREFIX}([A-Za-z0-9_-]{20,60})$`))?.[1];
  if (loginToken) {
    return sendMessage(chatId, t.loginConfirm, [[{ text: t.loginButton, callback_data: `login:${loginToken}` }]]);
  }

  if (text.startsWith("/start")) {
    await upsertTelegramUser(msg.from);
    return sendMessage(chatId, t.welcome(esc(msg.from.first_name ?? "")), [[{ text: t.openSite, url: `${siteUrl()}/${l}` }]]);
  }
  if (text === "/help" || text === "/yordam") return sendMessage(chatId, t.help);
  if (text === "/sorov") return sendMessage(chatId, t.askRequest);

  // Do'kon so'rovga javob beryapti (bot xabariga reply)
  const ref = (msg.reply_to_message?.text ?? msg.reply_to_message?.caption ?? "").match(REQUEST_REF);
  if (ref && msg.reply_to_message?.from?.is_bot) {
    const handled = await relaySellerAnswer(msg, Number(ref[1]));
    if (handled) return;
  }

  // Rasm — darhol so'rov sifatida
  if (photo) {
    const userId = await upsertTelegramUser(msg.from);
    return createRequest(chatId, userId, l, text || "📷", photo);
  }

  if (text.length < 2 || text.startsWith("/")) return sendMessage(chatId, t.tooShort);

  const hits = (await searchParts(text)).slice(0, 5);
  if (hits.length === 0) {
    return sendMessage(chatId, t.notFound, [[{ text: t.findForMe, callback_data: "req" }]], msg.message_id);
  }
  const lines = hits.map((h) => {
    const name = esc(l === "ru" ? h.nameRu : h.nameUz);
    const price = h.minPrice ? `${t.from} ${fmtPrice(h.minPrice)} ${t.sum}` : t.noOffers;
    return `• <a href="${siteUrl()}/${l}/qism/${h.id}">${name} — ${esc(h.brand)}</a>\n   <code>${esc(h.partNumber)}</code> · ${price}`;
  });
  return sendMessage(
    chatId,
    `${t.found(hits.length)}\n\n${lines.join("\n")}`,
    [
      [{ text: t.allResults, url: `${siteUrl()}/${l}/qidiruv?q=${encodeURIComponent(text)}` }],
      [{ text: t.findForMe, callback_data: "req" }],
    ],
    msg.message_id,
  );
}

/** "Topib bering" tugmasi: so'rov matni — tugma ostidagi xabar javob bergan asl xabar. */
async function handleCallback(cb: NonNullable<Update["callback_query"]>) {
  if (cb.data?.startsWith("login:")) return handleLoginCallback(cb, cb.data.slice(6));
  await tg("answerCallbackQuery", { callback_query_id: cb.id });
  const original = cb.message?.reply_to_message;
  if (cb.data !== "req" || !cb.message || !original) return;
  const text = (original.text ?? original.caption ?? "").trim();
  if (text.length < 2) return;
  // Tugmani olib tashlaymiz — ikki marta bosilmasin
  await tg("editMessageReplyMarkup", { chat_id: cb.message.chat.id, message_id: cb.message.message_id, reply_markup: { inline_keyboard: [] } });
  const userId = await upsertTelegramUser(cb.from);
  return createRequest(cb.message.chat.id, userId, langOf(cb.from), text, original.photo?.at(-1)?.file_id);
}

/** So'rovni saqlab, Telegram'i ulangan tasdiqlangan do'konlarga yuborish. */
export async function createRequest(chatId: number, userId: number, l: BotLang, text: string, photo?: string) {
  const t = botTexts[l];
  const [{ n }] = await db
    .select({ n: count() })
    .from(s.partRequests)
    .where(and(eq(s.partRequests.userId, userId), gte(s.partRequests.createdAt, new Date(Date.now() - 864e5))));
  if (n >= DAILY_REQUEST_LIMIT) return sendMessage(chatId, t.limit);

  const [req] = await db
    .insert(s.partRequests)
    .values({ userId, text: text.slice(0, 1000), photo: photo ?? null })
    .returning({ id: s.partRequests.id });

  const sellers = await db
    .select({ chatId: s.users.telegramId })
    .from(s.sellers)
    .innerJoin(s.users, eq(s.sellers.userId, s.users.id))
    .where(and(eq(s.sellers.verified, true), isNotNull(s.users.telegramId)));

  const body =
    `🔎 <b>So'rov #${req.id}</b> (Mosqism)\n\n${esc(text.slice(0, 1000))}\n\n` +
    `↩️ Javob berish uchun shu xabarga <b>reply</b> qiling: narx, bor-yo'qligi.\n` +
    `<i>Ответьте реплаем: цена и наличие.</i>`;
  await Promise.all(sellers.map((x) => (photo ? sendPhoto(x.chatId!, photo, body) : sendMessage(x.chatId!, body))));
  return sendMessage(chatId, t.requestSent(req.id, sellers.length));
}

/** Do'kon javobini so'rov egasiga yetkazish. Sotuvchi bo'lmasa — false (oddiy xabar sifatida davom etadi). */
async function relaySellerAnswer(msg: Message, requestId: number) {
  const [seller] = await db
    .select({ shopName: s.sellers.shopName, phone: s.sellers.phone, address: s.sellers.address })
    .from(s.sellers)
    .innerJoin(s.users, eq(s.sellers.userId, s.users.id))
    .where(eq(s.users.telegramId, msg.from!.id));
  if (!seller) return false;

  const answer = (msg.text ?? msg.caption ?? "").trim();
  const sellerLang = langOf(msg.from!);
  const [req] = await db
    .select({ id: s.partRequests.id, status: s.partRequests.status, chatId: s.users.telegramId })
    .from(s.partRequests)
    .innerJoin(s.users, eq(s.partRequests.userId, s.users.id))
    .where(eq(s.partRequests.id, requestId));
  if (!req?.chatId || req.status === "yopildi" || !answer) {
    await sendMessage(msg.chat.id, botTexts[sellerLang].requestClosed);
    return true;
  }

  // Xaridor tilini bilmaymiz — o'zbekcha (asosiy til)
  const t = botTexts.uz;
  const contacts = [seller.phone, seller.address].filter(Boolean).map((x) => esc(x!)).join(" · ");
  await sendMessage(req.chatId, `${t.sellerAnswer(req.id, esc(seller.shopName))}\n\n${esc(answer.slice(0, 1500))}${contacts ? `\n\n📞 ${t.contacts}: ${contacts}` : ""}`);
  await db.update(s.partRequests).set({ status: "javob_berildi" }).where(eq(s.partRequests.id, req.id));
  await sendMessage(msg.chat.id, botTexts[sellerLang].answerSent);
  return true;
}

/** "✅ Kirish" bosildi: token shu Telegram foydalanuvchisiga bog'lanadi, sayt sahifasi o'zi kiradi. */
async function handleLoginCallback(cb: NonNullable<Update["callback_query"]>, token: string) {
  const t = botTexts[langOf(cb.from)];
  const userId = await upsertTelegramUser(cb.from);
  const ok = await confirmLoginToken(token, userId);
  await tg("answerCallbackQuery", { callback_query_id: cb.id, text: ok ? t.loginDone : t.loginExpired });
  if (cb.message) {
    await tg("editMessageText", {
      chat_id: cb.message.chat.id,
      message_id: cb.message.message_id,
      text: ok ? `✅ ${t.loginDone}` : `⌛ ${t.loginExpired}`,
    });
  }
}
