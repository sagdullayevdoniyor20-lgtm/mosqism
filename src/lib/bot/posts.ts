import "server-only";
import { siteUrl } from "./api";

type Post = { text: string; buttons: { text: string; url: string }[][] };

/** Kanal postlari (HTML). /api/telegram/post?id=... bilan yuboriladi. */
export function channelPosts(): Record<string, Post[]> {
  const site = siteUrl();
  return {
    launch: [
      {
        text:
          `🚗 <b>Mosqism — mashinangizga MOS ehtiyot qismlar</b>\n\n` +
          `"Bu qism mashinamga tushadimi?" — endi bozorma-bozor so'rab yurish shart emas.\n\n` +
          `👤 <b>Xaridorlar uchun</b>\n` +
          `✅ Mashinangizni tanlang (Cobalt, Nexia 3, Gentra, Spark, Damas) — faqat unga <b>mos</b> keladigan qismlar chiqadi\n` +
          `⚖️ Original va analoglar yonma-yon, bir nechta do'kon narxi bir joyda\n` +
          `🔍 "kalodka" deb yozsangiz ham topadi — imlo xatosiga qaramaydi\n` +
          `🤖 @mosqismbot — qism nomini yozing, topib beradi. Topilmasa, rasmini yuboring: do'konlar narx bilan javob beradi\n` +
          `📦 Buyurtma holati to'g'ridan-to'g'ri Telegram'ga keladi\n` +
          `📱 Saytni telefonga ilova kabi o'rnatish mumkin\n\n` +
          `🏪 <b>Sotuvchilar uchun</b>\n` +
          `📢 E'lon berish bepul — do'kon 1 daqiqada ochiladi\n` +
          `📊 Shaxsiy kabinet: buyurtmalar, narx va qoldiqni boshqarish\n` +
          `📄 Prays-listni Excel/CSV fayl bilan bir zumda yuklash\n` +
          `🔔 Yangi buyurtma va xaridor so'rovlari darhol Telegram'ga keladi\n` +
          `🔝 TOP — e'loningizni ro'yxat boshiga chiqarish (hozircha bepul)\n` +
          `✔️ "Tasdiqlangan do'kon" belgisi — xaridor ishonchi oshadi\n\n` +
          `🚀 Birinchi sotuvchilardan bo'ling — pastdagi tugmani bosing!`,
        buttons: [
          [{ text: "📢 E'lon berish", url: `${site}/uz/elon-berish` }],
          [
            { text: "🌐 Saytni ochish", url: `${site}/uz` },
            { text: "🤖 Botga o'tish", url: "https://t.me/mosqismbot" },
          ],
        ],
      },
      {
        text:
          `🚗 <b>Mosqism — запчасти, которые ПОДХОДЯТ к вашей машине</b>\n\n` +
          `«Подойдёт ли эта деталь к моей машине?» — больше не нужно обходить рынки и переспрашивать.\n\n` +
          `👤 <b>Для покупателей</b>\n` +
          `✅ Выберите свою машину (Cobalt, Nexia 3, Gentra, Spark, Damas) — увидите только <b>подходящие</b> детали\n` +
          `⚖️ Оригинал и аналоги рядом, цены нескольких магазинов в одном месте\n` +
          `🔍 Найдёт, даже если написать с ошибкой — «колотка», «kalodka»\n` +
          `🤖 @mosqismbot — напишите название детали, бот найдёт. Не нашлось — пришлите фото: магазины ответят с ценой\n` +
          `📦 Статус заказа приходит прямо в Telegram\n` +
          `📱 Сайт можно установить на телефон как приложение\n\n` +
          `🏪 <b>Для продавцов</b>\n` +
          `📢 Размещение бесплатно — магазин открывается за 1 минуту\n` +
          `📊 Личный кабинет: заказы, цены и остатки\n` +
          `📄 Загрузка прайс-листа из Excel/CSV за минуту\n` +
          `🔔 Новые заказы и запросы покупателей сразу в Telegram\n` +
          `🔝 TOP — поднять объявление в начало списка (пока бесплатно)\n` +
          `✔️ Значок «Проверенный магазин» — больше доверия покупателей\n\n` +
          `🚀 Станьте одним из первых продавцов — нажмите кнопку ниже!`,
        buttons: [
          [{ text: "📢 Подать объявление", url: `${site}/ru/elon-berish` }],
          [
            { text: "🌐 Открыть сайт", url: `${site}/ru` },
            { text: "🤖 Перейти в бот", url: "https://t.me/mosqismbot" },
          ],
        ],
      },
    ],
  };
}
