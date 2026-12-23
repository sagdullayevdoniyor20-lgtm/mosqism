import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { hasLocale, type Locale } from "@/i18n";
import { langAlternates } from "@/lib/seo";

type Props = PageProps<"/[lang]/maxfiylik">;

/** Maxfiylik siyosati bo'yicha murojaatlar shu manzilga (Google OAuth consent screen'dagi support email bilan bir xil). */
const PRIVACY_CONTACT = "sagdullayevdoniyor20@gmail.com";
const UPDATED = { uz: "2026-yil 23-dekabr", ru: "23 декабря 2026 г." };

type Section = { h: string; p?: string[]; li?: string[] };

const TEXT: Record<Locale, { title: string; intro: string; sections: Section[] }> = {
  uz: {
    title: "Maxfiylik siyosati",
    intro:
      "Mosqism (mosqism.vercel.app) — avtomobil ehtiyot qismlari marketpleysi. Bu sahifada saytimiz va @mosqismbot Telegram boti qanday shaxsiy ma'lumotlarni yig'ishi, nima uchun ishlatishi va kimga berishi yozilgan.",
    sections: [
      {
        h: "1. Qanday ma'lumotlarni yig'amiz",
        li: [
          "Telegram orqali kirsangiz: Telegram ID raqamingiz, ism-familiyangiz yoki username'ingiz.",
          "Google orqali kirsangiz: Google hisobingizning identifikatori, ismingiz va tasdiqlangan email manzilingiz. Parolingizni ko'rmaymiz va saqlamaymiz.",
          "Buyurtma berganda: telefon raqamingiz, yetkazib berish manzili (agar yetkazishni tanlasangiz), buyurtma tarkibi, narxi, to'lov usuli va holati tarixi.",
          "Mashinangiz: tanlagan modelingiz va dvigatel turi — sizga mos qismlarni ko'rsatish uchun.",
          "Bot orqali «qism topib bering» so'rovi yuborsangiz: so'rov matni va yuborgan rasmingiz.",
          "Do'kon ochsangiz: do'kon nomi, telefon, manzil, e'lonlaringiz va narxlaringiz.",
        ],
        p: [
          "Bank kartasi ma'lumotlarini saqlamaymiz. Onlayn to'lov hozircha test rejimida ishlaydi va haqiqiy pul yechilmaydi.",
        ],
      },
      {
        h: "2. Cookie'lar",
        p: ["Faqat sayt ishlashi uchun zarur cookie'lardan foydalanamiz. O'zimiz reklama yoki kuzatuv (analitika) cookie'larini qo'ymaymiz. Kirish sahifasidagi Telegram tugmasi telegram.org'dan yuklanadi va Telegram o'z cookie'laridan foydalanishi mumkin. Ilovani o'rnatish taklifini yopganingiz brauzer xotirasida (localStorage) eslab qolinadi."],
        li: [
          "sid — tizimga kirganingizni eslab qoladi (30 kun).",
          "cart — savatingiz tarkibi (30 kun).",
          "garage — tanlagan mashinangiz (1 yil).",
          "bot_login va g_oauth — Telegram bot yoki Google orqali kirish jarayonida vaqtincha (5–10 daqiqa).",
        ],
      },
      {
        h: "3. Ma'lumotlardan nima uchun foydalanamiz",
        li: [
          "Hisobingizga kirishingiz uchun.",
          "Buyurtmangizni sotuvchiga yetkazish va bajarish uchun.",
          "Buyurtma holati va do'konlar javoblari haqida Telegram orqali xabar yuborish uchun.",
          "Mashinangizga mos qismlarni ko'rsatish uchun.",
          "Firibgarlik va suiiste'mollarning oldini olish uchun.",
        ],
      },
      {
        h: "4. Ma'lumotlarni kimga beramiz",
        li: [
          "Buyurtma bergan do'koningizga: ismingiz, telefon raqamingiz, yetkazish manzili va buyurtma tarkibi — buyurtmani bajarishi uchun.",
          "Do'kon ochgan bo'lsangiz: do'kon nomi, manzili va e'lonlari saytda hammaga ko'rinadi; telefon raqami buyurtma bergan yoki bot orqali javobingizni olgan xaridorga ko'rsatiladi.",
          "«Qism topib bering» so'rovi tasdiqlangan do'konlarga yuboriladi (matn va rasm). Do'kon javobi sizga bot orqali keladi.",
          "Xizmat ko'rsatuvchilarimiz: Vercel (sayt xostingi), Neon (ma'lumotlar bazasi), Telegram (bot va xabarnomalar), Google (Google orqali kirish). Ular ma'lumotlarni faqat bizga xizmat ko'rsatish uchun ishlatadi.",
        ],
        p: [
          "Ma'lumotlaringizni sotmaymiz va reklama uchun boshqalarga bermaymiz. Qonun talab qilgan hollarda vakolatli organlarga berilishi mumkin.",
        ],
      },
      {
        h: "5. Google ma'lumotlari",
        p: [
          "Google'dan olingan ma'lumotlar (ism, email, hisob identifikatori) faqat sizni Mosqism'ga kiritish va hisobingizni ko'rsatish uchun ishlatiladi. Ulardan foydalanish Google API Services User Data Policy talablariga, jumladan Limited Use talablariga mos keladi.",
        ],
      },
      {
        h: "6. Qancha vaqt saqlaymiz",
        p: [
          "Hisob ma'lumotlari va buyurtmalar tarixini hisobingiz mavjud bo'lgan vaqt davomida saqlaymiz. Hisobni o'chirishni so'rasangiz, ma'lumotlaringizni o'chiramiz; qonun bo'yicha saqlanishi shart bo'lgan buyurtma yozuvlari bundan mustasno.",
        ],
      },
      {
        h: "7. Sizning huquqlaringiz",
        li: [
          "Biz saqlagan ma'lumotlaringizni bilish va nusxasini olish.",
          "Noto'g'ri ma'lumotni tuzatish.",
          "Hisobingiz va ma'lumotlaringizni o'chirish.",
          "Google ruxsatini istalgan vaqtda Google hisobingiz sozlamalarida (Security → Third-party access) bekor qilish.",
        ],
      },
      {
        h: "8. O'zgarishlar",
        p: ["Siyosat o'zgarsa, shu sahifada yangilanadi va yangilangan sana ko'rsatiladi."],
      },
    ],
  },
  ru: {
    title: "Политика конфиденциальности",
    intro:
      "Mosqism (mosqism.vercel.app) — маркетплейс автозапчастей. На этой странице описано, какие персональные данные собирают наш сайт и Telegram-бот @mosqismbot, зачем они используются и кому передаются.",
    sections: [
      {
        h: "1. Какие данные мы собираем",
        li: [
          "При входе через Telegram: ваш Telegram ID, имя и фамилия или username.",
          "При входе через Google: идентификатор Google-аккаунта, имя и подтверждённый email. Ваш пароль мы не видим и не храним.",
          "При оформлении заказа: номер телефона, адрес доставки (если выбрана доставка), состав заказа, сумма, способ оплаты и история статусов.",
          "Ваш автомобиль: выбранная модель и тип двигателя — чтобы показывать подходящие запчасти.",
          "Запрос «найдите запчасть» через бота: текст запроса и отправленное фото.",
          "Если вы открываете магазин: название, телефон, адрес, ваши объявления и цены.",
        ],
        p: ["Данные банковских карт мы не храним. Онлайн-оплата сейчас работает в тестовом режиме, реальные деньги не списываются."],
      },
      {
        h: "2. Cookie",
        p: ["Мы используем только cookie, необходимые для работы сайта. Сами мы не ставим рекламных и аналитических cookie. Кнопка Telegram на странице входа загружается с telegram.org, и Telegram может использовать свои cookie. То, что вы закрыли предложение установить приложение, запоминается в браузере (localStorage)."],
        li: [
          "sid — запоминает, что вы вошли (30 дней).",
          "cart — содержимое корзины (30 дней).",
          "garage — выбранный автомобиль (1 год).",
          "bot_login и g_oauth — временно, во время входа через Telegram-бота или Google (5–10 минут).",
        ],
      },
      {
        h: "3. Зачем мы используем данные",
        li: [
          "Чтобы вы могли войти в аккаунт.",
          "Чтобы передать заказ продавцу и выполнить его.",
          "Чтобы присылать в Telegram уведомления о статусе заказа и ответы магазинов.",
          "Чтобы показывать запчасти, подходящие вашему автомобилю.",
          "Чтобы предотвращать мошенничество и злоупотребления.",
        ],
      },
      {
        h: "4. Кому мы передаём данные",
        li: [
          "Магазину, в котором вы сделали заказ: имя, телефон, адрес доставки и состав заказа — для выполнения заказа.",
          "Если у вас есть магазин: его название, адрес и объявления видны на сайте всем; телефон виден покупателю, который сделал заказ или получил ваш ответ через бота.",
          "Запрос «найдите запчасть» отправляется проверенным магазинам (текст и фото). Ответ магазина приходит вам через бота.",
          "Нашим поставщикам услуг: Vercel (хостинг), Neon (база данных), Telegram (бот и уведомления), Google (вход через Google). Они используют данные только для оказания нам услуг.",
        ],
        p: ["Мы не продаём ваши данные и не передаём их для рекламы. Данные могут быть переданы уполномоченным органам в случаях, предусмотренных законом."],
      },
      {
        h: "5. Данные Google",
        p: [
          "Данные, полученные от Google (имя, email, идентификатор аккаунта), используются только для входа в Mosqism и отображения вашего аккаунта. Их использование соответствует Google API Services User Data Policy, включая требования Limited Use.",
        ],
      },
      {
        h: "6. Сколько мы храним данные",
        p: [
          "Данные аккаунта и историю заказов мы храним, пока существует ваш аккаунт. По вашему запросу мы удалим аккаунт и данные, за исключением записей о заказах, которые мы обязаны хранить по закону.",
        ],
      },
      {
        h: "7. Ваши права",
        li: [
          "Узнать, какие ваши данные мы храним, и получить их копию.",
          "Исправить неверные данные.",
          "Удалить аккаунт и данные.",
          "В любой момент отозвать доступ Google в настройках Google-аккаунта (Безопасность → Сторонние приложения).",
        ],
      },
      {
        h: "8. Изменения",
        p: ["При изменении политики мы обновим эту страницу и укажем дату обновления."],
      },
    ],
  },
};

const CONTACT = {
  uz: { h: "9. Bog'lanish", p: "Ma'lumotlaringiz bo'yicha so'rovlar va hisobni o'chirish uchun yozing:" },
  ru: { h: "9. Контакты", p: "По вопросам о ваших данных и для удаления аккаунта пишите:" },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return { title: `${TEXT[lang].title} — Mosqism`, description: TEXT[lang].intro, alternates: langAlternates(lang, "/maxfiylik") };
}

export default async function PrivacyPage({ params }: Props) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = TEXT[lang];
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 leading-relaxed">
      <h1 className="font-heading text-3xl font-bold tracking-tight">{t.title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {lang === "ru" ? "Обновлено" : "Yangilangan sana"}: {UPDATED[lang]}
      </p>
      <p className="mt-6">{t.intro}</p>
      {t.sections.map((s) => (
        <section key={s.h} className="mt-8">
          <h2 className="text-lg font-bold">{s.h}</h2>
          {s.li && (
            <ul className="mt-3 list-disc space-y-1.5 pl-5">
              {s.li.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          )}
          {s.p?.map((x) => (
            <p key={x} className="mt-3">
              {x}
            </p>
          ))}
        </section>
      ))}
      <section className="mt-8">
        <h2 className="text-lg font-bold">{CONTACT[lang].h}</h2>
        <p className="mt-3">
          {CONTACT[lang].p}{" "}
          <a href={`mailto:${PRIVACY_CONTACT}`} className="font-medium text-primary underline">
            {PRIVACY_CONTACT}
          </a>
        </p>
      </section>
    </article>
  );
}
