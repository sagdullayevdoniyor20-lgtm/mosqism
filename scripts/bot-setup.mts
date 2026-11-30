/**
 * Telegram botni saytga ulash (bir marta, deploy'dan keyin):
 *   npm run bot:setup
 * Kerak: TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, NEXT_PUBLIC_SITE_URL (https://...)
 * Login vidjeti uchun alohida: @BotFather → /setdomain → sayt domeni.
 */
import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");

if (!token || !secret || !site?.startsWith("https://")) {
  console.error("✗ TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET va NEXT_PUBLIC_SITE_URL (https://) kerak");
  process.exit(1);
}
if (!/^[A-Za-z0-9_-]{16,256}$/.test(secret)) {
  console.error("✗ TELEGRAM_WEBHOOK_SECRET: 16–256 belgi, faqat A-Z a-z 0-9 _ -");
  process.exit(1);
}

async function call(method: string, body: Record<string, unknown>) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as { ok: boolean; description?: string };
  console.log(`${data.ok ? "✓" : "✗"} ${method}${data.description ? ` — ${data.description}` : ""}`);
  if (!data.ok) process.exitCode = 1;
}

await call("setWebhook", {
  url: `${site}/api/telegram`,
  secret_token: secret,
  allowed_updates: ["message", "callback_query"],
  drop_pending_updates: true,
});
await call("setMyCommands", {
  commands: [
    { command: "start", description: "Boshlash" },
    { command: "sorov", description: "Qism so'rovi qoldirish" },
    { command: "yordam", description: "Qanday ishlaydi" },
  ],
});
await call("setMyCommands", {
  language_code: "ru",
  commands: [
    { command: "start", description: "Начать" },
    { command: "sorov", description: "Оставить запрос на деталь" },
    { command: "yordam", description: "Как это работает" },
  ],
});
await call("setMyDescription", {
  description: "Mashinangizga mos ehtiyot qismlar: qism nomini yozing — topib beraman. Buyurtma holatlari shu yerga keladi.",
});
await call("setMyDescription", {
  language_code: "ru",
  description: "Запчасти, подходящие к вашей машине: напишите название детали — найду. Статусы заказов приходят сюда.",
});
