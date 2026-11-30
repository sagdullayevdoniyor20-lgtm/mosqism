# Mosqism

**Mashinangizga mos. Aniq.** — avto ehtiyot qismlar marketpleysi. Asosiy g'oya: mashinani tanlaysiz va faqat unga **mos keladigan** qismlarni ko'rasiz (original + analoglar, bir nechta do'kon narxi).

> Hozircha MVP 1-bosqich. Barcha qism raqamlari `DEMO-` bilan boshlanadi — bu namoyish ma'lumotlari, haqiqiy katalog emas.

## Stack

- Next.js 16 (App Router, Cache Components) + TypeScript
- PostgreSQL + Drizzle ORM — lokalda **PGlite** (o'rnatishsiz Postgres, `.data/pglite`), production'da Neon
- Tailwind CSS 4 + shadcn/ui, Manrope shrifti
- i18n: `uz` (lotin) va `ru` — `/uz`, `/ru` yo'llari, `src/i18n/dictionaries`

## Ishga tushirish

```bash
npm install
npm run db:reset   # baza yaratish + migratsiya + demo seed
npm run dev        # http://localhost:3000
```

| Buyruq | Vazifasi |
|---|---|
| `npm run db:generate` | `src/db/schema.ts` o'zgarganda yangi migratsiya |
| `npm run db:migrate` | migratsiyalarni qo'llash |
| `npm run db:seed` | demo ma'lumotlar (5 model, 64 qism, 158 taklif) |
| `npm run db:reset` | bazani o'chirib, qaytadan yaratish |

> PGlite bazasini bir vaqtda faqat bitta jarayon ochadi: seed yoki migratsiyadan oldin dev serverni to'xtating.
> Server keskin o'chirilsa (Ctrl+C emas, jarayonni "o'ldirish"), papka buzilishi mumkin —
> belgisi: `PGlite failed to initialize properly`. Yechim: `npm run db:reset`.

## Sahifalar

| Yo'l | Nima |
|---|---|
| `/uz`, `/ru` | Mashina tanlash → mos qismlar, kategoriya filtri (`?mod=…&cat=…`) |
| `/uz/qism/[id]` | Qism: mashinangizga mosmi, sotuvchilar takliflari (TOP birinchi), analoglar, mos mashinalar |
| `/uz/qidiruv?q=…` | Imlo xatolariga chidamli qidiruv (`pg_trgm` + sinonimlar: "kalodka" → kolodka); mashinangizga moslari birinchi |

Qidiruv hozircha Postgres `pg_trgm` bilan — alohida server kerak emas. Katalog kattalashganda Meilisearch'ga o'tiladi.

## Tuzilma

```
brand/              logo, favicon, brend qo'llanma (brand.html)
docs/reja.py        reja jadvali (Google Sheets'ga yuklanadi)
drizzle/            SQL migratsiyalar
src/db/             schema.ts, index.ts (ulanish), seed.ts
src/i18n/           lug'atlar (uz, ru)
src/lib/queries.ts  so'rovlar — getFittingParts() asosiy moslik so'rovi
src/proxy.ts        / → /uz yoki /ru (cookie yoki brauzer tili)
src/app/[lang]/     sahifalar
```

## Moslik modeli

`makes → models → generations → modifications` — mashina ierarxiyasi.
`parts` — katalogdagi qism, `part_fitments` — qaysi modifikatsiyaga mosligi (`verified`, `source`),
`offers` — sotuvchilar narxi: bitta qismni ko'p sotuvchi sotadi.
