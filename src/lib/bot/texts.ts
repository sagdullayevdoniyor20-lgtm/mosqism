import "server-only";

export type BotLang = "uz" | "ru";

export const botTexts = {
  uz: {
    welcome: (name: string) =>
      `Assalomu alaykum, ${name}! 👋\n\n<b>Mosqism</b> — mashinangizga <b>mos</b> ehtiyot qismlar.\n\n` +
      `🔎 Qism nomini yoki raqamini yozing, masalan: <i>Cobalt old kolodka</i> — men topib beraman.\n` +
      `📷 Topilmasa yoki nomini bilmasangiz — rasmini yuboring, do'konlarga so'rov jo'nataman.\n` +
      `🔔 Buyurtmalaringiz holati shu yerga keladi.`,
    help:
      `Qanday ishlaydi:\n• Qism nomi yoki raqamini yozing — saytdan mos variantlarni topaman\n` +
      `• Topilmasa — "Topib bering" tugmasi yoki rasm: so'rov do'konlarga boradi, javoblarini shu yerga yuboraman\n` +
      `• /sorov — qism so'rovini qoldirish`,
    askRequest: "Qanday qism kerak? Mashina, yil va qism nomini bitta xabarda yozing (yoki rasm yuboring).",
    found: (n: number) => `Topildi: ${n} ta. Eng mos kelganlari:`,
    from: "dan",
    sum: "so'm",
    noOffers: "hozircha sotuvda yo'q",
    allResults: "Hammasini saytda ko'rish",
    notFound: "Katalogdan topilmadi. Do'konlarga so'rov yuboraymi?",
    findForMe: "🔎 Topib bering",
    tooShort: "Qism nomini aniqroq yozing (kamida 2 harf).",
    requestSent: (id: number, n: number) =>
      n > 0
        ? `✅ So'rov #${id} ${n} ta do'konga yuborildi. Javoblar shu yerga keladi.`
        : `✅ So'rov #${id} qabul qilindi. Do'konlar ulanganida javoblar shu yerga keladi.`,
    limit: "Bugun so'rovlar soni chegarasiga yetdingiz (5 ta). Ertaga yana urinib ko'ring.",
    sellerAnswer: (id: number, shop: string) => `🏪 <b>${shop}</b> — so'rov #${id} javobi:`,
    contacts: "Bog'lanish",
    answerSent: "✅ Javobingiz xaridorga yuborildi.",
    requestClosed: "Bu so'rov yopilgan.",
    openSite: "🌐 Saytni ochish",
    loginConfirm:
      "🔐 <b>Mosqism saytiga kirish</b>\n\nKirishni tasdiqlash uchun pastdagi tugmani bosing.\n" +
      "<i>Saytda o'zingiz \"Bot orqali kirish\" tugmasini bosmagan bo'lsangiz — bosmang.</i>",
    loginButton: "✅ Kirish",
    loginDone: "Kirish tasdiqlandi — saytga qayting, sahifa o'zi yangilanadi.",
    loginExpired: "Havola eskirgan. Saytda \"Bot orqali kirish\" tugmasini qaytadan bosing.",
  },
  ru: {
    welcome: (name: string) =>
      `Здравствуйте, ${name}! 👋\n\n<b>Mosqism</b> — запчасти, которые <b>подходят</b> к вашей машине.\n\n` +
      `🔎 Напишите название или номер детали, например: <i>Cobalt передние колодки</i> — я найду.\n` +
      `📷 Не нашлось или не знаете названия — пришлите фото, отправлю запрос магазинам.\n` +
      `🔔 Статусы ваших заказов будут приходить сюда.`,
    help:
      `Как это работает:\n• Напишите название или номер детали — найду подходящие варианты на сайте\n` +
      `• Не нашлось — кнопка «Найдите мне» или фото: запрос уйдёт магазинам, ответы пришлю сюда\n` +
      `• /sorov — оставить запрос на деталь`,
    askRequest: "Какая деталь нужна? Напишите одним сообщением машину, год и деталь (или пришлите фото).",
    found: (n: number) => `Найдено: ${n}. Самые подходящие:`,
    from: "от",
    sum: "сум",
    noOffers: "пока нет в продаже",
    allResults: "Все результаты на сайте",
    notFound: "В каталоге не нашлось. Отправить запрос магазинам?",
    findForMe: "🔎 Найдите мне",
    tooShort: "Напишите название детали точнее (минимум 2 буквы).",
    requestSent: (id: number, n: number) =>
      n > 0
        ? `✅ Запрос #${id} отправлен в ${n} магазин(а). Ответы придут сюда.`
        : `✅ Запрос #${id} принят. Ответы придут сюда, когда магазины подключатся.`,
    limit: "Сегодня достигнут лимит запросов (5). Попробуйте завтра.",
    sellerAnswer: (id: number, shop: string) => `🏪 <b>${shop}</b> — ответ на запрос #${id}:`,
    contacts: "Контакты",
    answerSent: "✅ Ваш ответ отправлен покупателю.",
    requestClosed: "Этот запрос закрыт.",
    openSite: "🌐 Открыть сайт",
    loginConfirm:
      "🔐 <b>Вход на сайт Mosqism</b>\n\nНажмите кнопку ниже, чтобы подтвердить вход.\n" +
      "<i>Если вы не нажимали «Войти через бота» на сайте — не нажимайте.</i>",
    loginButton: "✅ Войти",
    loginDone: "Вход подтверждён — вернитесь на сайт, страница обновится сама.",
    loginExpired: "Ссылка устарела. Нажмите «Войти через бота» на сайте ещё раз.",
  },
} satisfies Record<BotLang, Record<string, unknown>>;
