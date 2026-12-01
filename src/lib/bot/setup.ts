import "server-only";
import { siteUrl, tg } from "./api";

/** Webhook, buyruqlar va tavsif (uz, ru). /api/telegram/setup va scripts/bot-setup.mts dan chaqiriladi. */
export async function setupBot() {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!process.env.TELEGRAM_BOT_TOKEN || !secret) throw new Error("TELEGRAM_BOT_TOKEN va TELEGRAM_WEBHOOK_SECRET kerak");
  const url = `${siteUrl()}/api/telegram`;
  const results: Record<string, boolean> = {};
  const run = async (name: string, method: string, body: Record<string, unknown>) => {
    results[name] = (await tg(method, body)) !== null;
  };
  await run("webhook", "setWebhook", {
    url,
    secret_token: secret,
    allowed_updates: ["message", "callback_query"],
    drop_pending_updates: true,
  });
  await run("commands_uz", "setMyCommands", {
    commands: [
      { command: "start", description: "Boshlash" },
      { command: "sorov", description: "Qism so'rovi qoldirish" },
      { command: "yordam", description: "Qanday ishlaydi" },
    ],
  });
  await run("commands_ru", "setMyCommands", {
    language_code: "ru",
    commands: [
      { command: "start", description: "Начать" },
      { command: "sorov", description: "Оставить запрос на деталь" },
      { command: "yordam", description: "Как это работает" },
    ],
  });
  await run("description_uz", "setMyDescription", {
    description: "Mashinangizga mos ehtiyot qismlar: qism nomini yozing — topib beraman. Buyurtma holatlari shu yerga keladi.",
  });
  await run("description_ru", "setMyDescription", {
    language_code: "ru",
    description: "Запчасти, подходящие к вашей машине: напишите название детали — найду. Статусы заказов приходят сюда.",
  });
  const info = await tg<{ url: string; pending_update_count: number; last_error_message?: string }>("getWebhookInfo", {});
  const me = await tg<{ username: string }>("getMe", {});
  return { url, bot: me?.username ?? null, results, webhook: info };
}
