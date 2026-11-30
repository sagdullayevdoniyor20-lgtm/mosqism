# Mosqism

**Mashinangizga mos. Aniq.** — avto ehtiyot qismlar marketpleysi. Asosiy g'oya: mashinani tanlaysiz va faqat unga **mos keladigan** qismlarni ko'rasiz (original + analoglar, bir nechta do'kon narxi).

> Hozircha MVP 4-bosqich. Barcha qism raqamlari `DEMO-` bilan boshlanadi — bu namoyish ma'lumotlari, haqiqiy katalog emas.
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

`.env.local` da `TELEGRAM_BOT_TOKEN` va `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` (@BotFather), botga `/setdomain` bilan
sayt domenini ulang. Telegram vidjeti `localhost` da ishlamaydi — lokalda `/uz/kirish` sahifasida faqat dev rejimidagi
"Demo xaridor / Demo sotuvchi / Demo admin" tugmalari bor (production'da yo'q; sotuvchi va admin hisoblari seed'da yaratiladi).

## Sahifalar

| Yo'l | Nima |
|---|---|
| `/uz`, `/ru` | Mashina tanlash → mos qismlar, kategoriya filtri (`?mod=…&cat=…`) |
| `/uz/qism/[id]` | Qism: mashinangizga mosmi, sotuvchilar takliflari (TOP birinchi), analoglar, mos mashinalar |
| `/uz/qidiruv?q=…` | Imlo xatolariga chidamli qidiruv (`pg_trgm` + sinonimlar: "kalodka" → kolodka); mashinangizga moslari birinchi |
| `/uz/kirish` | Telegram orqali kirish (lokalda — demo kirish) |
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
scripts/            db-server.mts (lokal Postgres), db-reset.mts
src/db/             schema.ts, index.ts (pg ulanish), seed.ts
src/app/actions/    server actionlar: savat, buyurtma, kirish
src/lib/            session, cart, orders, telegram, queries
src/i18n/           lug'atlar (uz, ru)
src/lib/queries.ts  so'rovlar — getFittingParts() asosiy moslik so'rovi
src/proxy.ts        / → /uz yoki /ru (cookie yoki brauzer tili)
src/app/[lang]/     sahifalar
```

## Moslik modeli

`makes → models → generations → modifications` — mashina ierarxiyasi.
`parts` — katalogdagi qism, `part_fitments` — qaysi modifikatsiyaga mosligi (`verified`, `source`),
`offers` — sotuvchilar narxi: bitta qismni ko'p sotuvchi sotadi.
