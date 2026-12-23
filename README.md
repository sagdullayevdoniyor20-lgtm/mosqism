# Mosqism

**Mashinangizga mos. Aniq.** — avto ehtiyot qismlar marketpleysi. Asosiy g'oya: mashinani tanlaysiz va faqat unga **mos keladigan** qismlarni ko'rasiz (original + analoglar, bir nechta do'kon narxi).

> Hozircha MVP 5-bosqich (deploy oldidan). Barcha qism raqamlari `DEMO-` bilan boshlanadi — bu namoyish ma'lumotlari, haqiqiy katalog emas.
> To'lov — faqat TEST rejim (haqiqiy pul yechilmaydi).

## Stack

- Next.js 16 (App Router, Cache Components, Server Actions) + TypeScript
- PostgreSQL + Drizzle ORM (`pg` drayveri, `DATABASE_URL`) — lokalda **PGlite** alohida jarayonda (`npm run db:server`), production'da Neon
- Tailwind CSS 4 + shadcn/ui, Manrope shrifti
- i18n: `uz` (lotin) va `ru` — `/uz`, `/ru` yo'llari, `src/i18n/dictionaries`

## Ishga tushirish

```bash
npm install
cp .env.example .env.local   # SESSION_SECRET ni to'ldiring (fayl ichida buyruq bor)

# 1-terminal: lokal Postgres (ochiq tursin, to'xtatish — Ctrl+C)
npm run db:server

# 2-terminal
npm run db:reset   # tozalash + migratsiya + demo seed (faqat localhost bazada ishlaydi)
npm run dev        # http://localhost:3000
```

| Buyruq | Vazifasi |
|---|---|
| `npm run db:server` | PGlite + `pg_trgm`, `127.0.0.1:5433` (ma'lumot `.data/pglite` da) |
| `npm run db:generate` | `src/db/schema.ts` o'zgarganda yangi migratsiya |
| `npm run db:migrate` | migratsiyalarni qo'llash |
| `npm run db:seed` | demo ma'lumotlar (5 model, 64 qism, 158 taklif) |
| `npm run db:reset` | lokal bazani tozalab, qaytadan yaratish |

> `db:server` ni Ctrl+C bilan to'xtating — baza to'g'ri yopiladi. Jarayon keskin o'ldirilsa va keyin
> `PGlite failed to initialize properly` chiqsa: `.data/pglite` ni o'chiring va `db:server` + `db:reset`.

### Telegram login

`.env.local` da `TELEGRAM_BOT_TOKEN` va `TELEGRAM_BOT_USERNAME` (@BotFather), botga `/setdomain` bilan
sayt domenini ulang. Telegram vidjeti `localhost` da ishlamaydi — lokalda `/uz/kirish` sahifasida faqat dev rejimidagi
"Demo xaridor / Demo sotuvchi / Demo admin" tugmalari bor (production'da yo'q; sotuvchi va admin hisoblari seed'da yaratiladi).

### Google orqali kirish

Ixtiyoriy: `GOOGLE_CLIENT_ID` va `GOOGLE_CLIENT_SECRET` bo'lmasa, tugma ko'rinmaydi. Kutubxonasiz, OAuth 2.0 + PKCE
(`src/lib/google.ts`). Telegram'dan farqli o'laroq, `localhost` da ham ishlaydi.

1. Google Cloud Console → *OAuth consent screen*: External, scope'lar `openid`, `email`, `profile` → **Publish app**
   (aks holda faqat test ro'yxatidagilar kira oladi).
2. *Credentials → OAuth client ID → Web application* → *Authorized redirect URIs*:
   `http://localhost:3000/api/auth/google/callback` va `https://<domen>/api/auth/google/callback`.
3. Kalitlarni `.env.local` va Vercel'ga yozing. Callback manzili `NEXT_PUBLIC_SITE_URL` dan olinadi —
   Vercel'da production domeni bo'lishi shart. Preview (`*.vercel.app`) manzillarida Google kirishi ishlamaydi.

| Yo'l | Nima |
|---|---|
| `/api/auth/google?lang&next[&link=1]` | `state` + PKCE cookie (`g_oauth`, 10 daqiqa) → Google'ga yo'naltirish |
| `/api/auth/google/callback` | state tekshiruvi, `code` → `id_token` (iss/aud/exp), user topish/yaratish yoki ulash, sessiya |

**Hisoblar**: `users.google_sub` (unique) va `users.email`. Email bo'yicha avtomatik birlashtirilmaydi.
Kirgan foydalanuvchi `/uz/kirish?link=1` sahifasida ikkinchi usulni ulaydi (Telegram vidjeti kirgan holda bosilsa —
`telegram_id` joriy hisobga yoziladi). Usul boshqa hisobda band bo'lsa — `error=google_taken` / `telegram_taken`.
Xabarnomalar faqat Telegram orqali keladi, shuning uchun Telegram'siz hisoblarga buyurtmalar va kabinet sahifasida eslatma chiqadi.

### Telegram bot

Bot — `POST /api/telegram` (webhook, `TELEGRAM_WEBHOOK_SECRET` bilan himoyalangan). Deploy'dan keyin bir marta:

```bash
# .env.local (yoki Vercel env): TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, NEXT_PUBLIC_SITE_URL=https://...
npm run bot:setup    # setWebhook + buyruqlar (/start, /sorov, /yordam) + tavsif (uz, ru)
```

- **Qism qidirish**: qism nomi yoki raqamini yozing — saytdagi qidiruv (imlo xatolariga chidamli), 5 ta natija havola bilan
- **"Qism topib bering"**: topilmasa "Topib bering" tugmasi yoki rasm yuboring → so'rov (`part_requests`) Telegram'i ulangan
  tasdiqlangan do'konlarga boradi → do'kon shu xabarga **reply** qiladi → javob (narx, telefon, manzil) xaridorga yetkaziladi.
  Kuniga 5 ta so'rov
- **Xabarnomalar**: yangi buyurtma → sotuvchiga; holat o'zgardi → xaridorga; xaridor bekor qildi → sotuvchiga.
  `after()` bilan — javobni sekinlashtirmaydi; token bo'lmasa jim o'tkazib yuboriladi. Xabar faqat Telegram orqali kirganlarga
  (login vidjeti `request_access=write` so'raydi)

### PWA

`manifest.webmanifest` (standalone, maskable ikonka), `public/sw.js` — statik fayllar keshlanadi, tarmoq yo'q bo'lsa
`/offline.html`; shaxsiy sahifalar (savat, buyurtmalar) keshlanmaydi. `experimental.useOffline`: uzilishda navigatsiya va
server actionlar kutib turadi va aloqa tiklanganda qayta yuboriladi. Android'da "O'rnatish" tugmasi, iOS'da yo'riqnoma.
Service worker faqat production build'da (`npm run build && npm start`) ro'yxatdan o'tadi.

## Testlar

```bash
npm test             # Vitest — baza kerak emas: har test fayli uchun xotirada PGlite (migratsiya + demo seed)
npm run typecheck
npm run lint
```

Qamrov: moslik so'rovi (faqat tanlangan mashina, eng arzon faol taklif), qidiruv sinonimlari, buyurtmaning sotuvchilarga
bo'linishi va qoldiq (yetmasa — tranzaksiya bekor), bekor qilish, sotuvchi holat zanjiri va umumiy holat, ruxsatlar,
CSV import, sessiya va Telegram imzolari, bot (qidiruv, so'rov → do'kon → javob, limit) va buyurtma xabarnomalari.
`next/cache`, `next/headers`, `redirect`, `after` — `test/setup.ts` da almashtirilgan. CI: `.github/workflows/ci.yml`.

Lighthouse (mobil, production build): bosh sahifa — Performance 95–99, LCP 0.8s; qism sahifasi — 97, LCP 0.9s, CLS 0;
SEO 100, Best practices 100. Accessibility 96–97: oq matn + `#F97316` tugmalar kontrasti 2.8:1 (WCAG 4.5:1 talab qiladi).

## Sahifalar

| Yo'l | Nima |
|---|---|
| `/uz`, `/ru` | Mashina tanlash → mos qismlar, kategoriya filtri (`?mod=…&cat=…`) |
| `/uz/qism/[id]` | Qism: mashinangizga mosmi, sotuvchilar takliflari (TOP birinchi), analoglar, mos mashinalar |
| `/uz/qidiruv?q=…` | Imlo xatolariga chidamli qidiruv (`pg_trgm` + sinonimlar: "kalodka" → kolodka); mashinangizga moslari birinchi |
| `/uz/kirish` | Telegram yoki Google orqali kirish (lokalda — demo kirish); `?link=1` — kirish usullarini ulash |
| `/uz/savat` | Savat (sotuvchilar bo'yicha) va rasmiylashtirish: telefon, olib ketish / yetkazish, to'lov usuli |
| `/uz/tolov/[id]` | TEST to'lov (Click/Payme o'rniga) |
| `/uz/buyurtmalar` | Buyurtmalar, sotuvchilarga bo'lingan tarkib, status tarixi, bekor qilish |
| `/uz/sotuvchi` | Sotuvchi kabineti: statistika, buyurtmalar va holat zanjiri (yangi → tasdiqlandi → yig'ilmoqda → tayyor/yo'lda → yetkazildi), bekor qilish |
| `/uz/sotuvchi/takliflar` | Narx va qoldiqni tahrirlash, yashirish, TOP (7 kun, MVP'da bepul) |
| `/uz/sotuvchi/import` | CSV prays-list: `part_number;price;stock;condition` — OEM raqam bo'yicha bog'lanadi, topilmagani adminga |
| `/uz/admin` | Do'konlarni tasdiqlash, tasdiqlanmagan mosliklar, bog'lanmagan import qatorlari |

Qidiruv hozircha Postgres `pg_trgm` bilan — alohida server kerak emas. Katalog kattalashganda Meilisearch'ga o'tiladi.

## Tuzilma

```
brand/              logo, favicon, brend qo'llanma (brand.html)
docs/reja.py        reja jadvali (Google Sheets'ga yuklanadi)
drizzle/            SQL migratsiyalar
scripts/            db-server.mts (lokal Postgres), db-reset.mts, bot-setup.mts
src/db/             schema.ts, index.ts (pg ulanish), demo-data.ts (seedDemo), seed.mts
src/app/actions/    server actionlar: savat, buyurtma, kirish, sotuvchi, admin
src/app/api/        telegram (bot webhook), auth/telegram (login)
src/lib/            session, cart, orders, telegram, queries, notify (xabarnomalar)
src/lib/bot/        bot: api.ts (Bot API), handle-update.ts, texts.ts (uz, ru)
test/               Vitest testlari, test bazasi (PGlite)
src/i18n/           lug'atlar (uz, ru)
src/lib/queries.ts  so'rovlar — getFittingParts() asosiy moslik so'rovi
src/proxy.ts        / → /uz yoki /ru (cookie yoki brauzer tili)
src/app/[lang]/     sahifalar
```

## Moslik modeli

`makes → models → generations → modifications` — mashina ierarxiyasi.
`parts` — katalogdagi qism, `part_fitments` — qaysi modifikatsiyaga mosligi (`verified`, `source`),
`offers` — sotuvchilar narxi: bitta qismni ko'p sotuvchi sotadi.
