/**
 * DEMO seed. Barcha qism raqamlari "DEMO-" bilan boshlanadi — bu haqiqiy
 * katalog ma'lumoti EMAS. Moslik va narxlar namoyish uchun.
 * Ishga tushirish: npm run db:reset
 */
import { existsSync } from "node:fs";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as s from "./schema";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const client = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
const db = drizzle(client, { schema: s });

type Fuel = (typeof s.fuelEnum.enumValues)[number];
type Tr = (typeof s.transmissionEnum.enumValues)[number];

const VEHICLES: {
  model: string; slug: string;
  gens: { name: string; from: number; to: number | null; mods: [string, Fuel, Tr, number][] }[];
}[] = [
  { model: "Cobalt", slug: "cobalt", gens: [{ name: "2-avlod", from: 2013, to: null, mods: [["1.5 L2C", "benzin", "MT", 106], ["1.5 L2C", "benzin", "AT", 106], ["1.5 L2C", "metan", "MT", 106]] }] },
  { model: "Nexia 3", slug: "nexia-3", gens: [{ name: "T250", from: 2016, to: 2020, mods: [["1.5 L2C", "benzin", "MT", 106], ["1.5 L2C", "benzin", "AT", 106]] }] },
  { model: "Gentra", slug: "gentra", gens: [{ name: "J200", from: 2013, to: null, mods: [["1.5 B15D2", "benzin", "MT", 107], ["1.5 B15D2", "benzin", "AT", 107]] }] },
  { model: "Spark", slug: "spark", gens: [{ name: "M300", from: 2010, to: 2022, mods: [["1.25 B12D1", "benzin", "MT", 85], ["1.25 B12D1", "benzin", "AT", 85]] }] },
  { model: "Damas", slug: "damas", gens: [{ name: "2-avlod", from: 2014, to: null, mods: [["0.8 F8C", "benzin", "MT", 38], ["0.8 F8C", "metan", "MT", 38]] }] },
];

const CATEGORIES: [string, string, string, string | null][] = [
  // slug, uz, ru, parent
  ["tormoz", "Tormoz tizimi", "Тормозная система", null],
  ["kolodka", "Tormoz kolodkalari", "Тормозные колодки", "tormoz"],
  ["tormoz-disk", "Tormoz disklari", "Тормозные диски", "tormoz"],
  ["dvigatel", "Dvigatel", "Двигатель", null],
  ["filtr", "Filtrlar", "Фильтры", "dvigatel"],
  ["svecha", "Svechalar", "Свечи зажигания", "dvigatel"],
  ["remen", "Remenlar", "Ремни", "dvigatel"],
  ["osma", "Osma (podveska)", "Подвеска", null],
  ["amortizator", "Amortizatorlar", "Амортизаторы", "osma"],
  ["sharovoy", "Sharovoy va rul uchliklari", "Шаровые и наконечники", "osma"],
  ["elektr", "Elektrika", "Электрика", null],
  ["akkumulyator", "Akkumulyatorlar", "Аккумуляторы", "elektr"],
  ["lampa", "Lampalar", "Лампы", "elektr"],
];

const BRANDS: [string, string, boolean][] = [
  ["GM", "Koreya/O'zbekiston", true],
  ["Bosch", "Germaniya", false],
  ["NGK", "Yaponiya", false],
  ["Hi-Q", "Koreya", false],
  ["Mann", "Germaniya", false],
  ["Kayaba", "Yaponiya", false],
  ["Gates", "AQSh", false],
  ["Varta", "Germaniya", false],
  ["Philips", "Niderlandiya", false],
];

// Qism shablonlari: kategoriya, nom uz/ru, qaysi modellarga mos, pozitsiya, brendlar (birinchisi — original)
type Tpl = { cat: string; uz: string; ru: string; fits: string[]; pos?: (typeof s.positionEnum.enumValues)[number]; brands: string[]; base: number; specs?: Record<string, string> };
const L2C = ["cobalt", "nexia-3"];
const TEMPLATES: Tpl[] = [
  { cat: "kolodka", uz: "Old tormoz kolodkasi", ru: "Колодки тормозные передние", fits: L2C, pos: "old", brands: ["GM", "Bosch", "Hi-Q"], base: 185000 },
  { cat: "kolodka", uz: "Orqa tormoz kolodkasi (baraban)", ru: "Колодки тормозные задние (барабан)", fits: L2C, pos: "orqa", brands: ["GM", "Hi-Q"], base: 160000 },
  { cat: "kolodka", uz: "Old tormoz kolodkasi", ru: "Колодки тормозные передние", fits: ["gentra"], pos: "old", brands: ["GM", "Bosch", "Hi-Q"], base: 210000 },
  { cat: "kolodka", uz: "Old tormoz kolodkasi", ru: "Колодки тормозные передние", fits: ["spark"], pos: "old", brands: ["GM", "Hi-Q"], base: 150000 },
  { cat: "kolodka", uz: "Old tormoz kolodkasi", ru: "Колодки тормозные передние", fits: ["damas"], pos: "old", brands: ["GM", "Hi-Q"], base: 120000 },
  { cat: "tormoz-disk", uz: "Old tormoz diski", ru: "Диск тормозной передний", fits: L2C, pos: "old", brands: ["GM", "Bosch"], base: 320000, specs: { "Diametr": "256 mm" } },
  { cat: "tormoz-disk", uz: "Old tormoz diski", ru: "Диск тормозной передний", fits: ["gentra"], pos: "old", brands: ["GM", "Bosch"], base: 360000, specs: { "Diametr": "256 mm" } },
  { cat: "filtr", uz: "Moy filtri", ru: "Фильтр масляный", fits: [...L2C, "gentra"], brands: ["GM", "Mann", "Bosch"], base: 45000 },
  { cat: "filtr", uz: "Moy filtri", ru: "Фильтр масляный", fits: ["spark", "damas"], brands: ["GM", "Mann"], base: 40000 },
  { cat: "filtr", uz: "Havo filtri", ru: "Фильтр воздушный", fits: L2C, brands: ["GM", "Mann", "Bosch"], base: 65000 },
  { cat: "filtr", uz: "Havo filtri", ru: "Фильтр воздушный", fits: ["gentra"], brands: ["GM", "Mann"], base: 70000 },
  { cat: "filtr", uz: "Salon filtri", ru: "Фильтр салонный", fits: L2C, brands: ["GM", "Mann", "Bosch"], base: 55000 },
  { cat: "filtr", uz: "Yoqilg'i filtri", ru: "Фильтр топливный", fits: [...L2C, "gentra", "spark"], brands: ["GM", "Bosch"], base: 75000 },
  { cat: "svecha", uz: "O't oldirish svechasi (4 dona)", ru: "Свечи зажигания (4 шт)", fits: [...L2C, "gentra"], brands: ["GM", "NGK", "Bosch"], base: 140000 },
  { cat: "svecha", uz: "O't oldirish svechasi (4 dona)", ru: "Свечи зажигания (4 шт)", fits: ["spark"], brands: ["GM", "NGK"], base: 130000 },
  { cat: "svecha", uz: "O't oldirish svechasi (3 dona)", ru: "Свечи зажигания (3 шт)", fits: ["damas"], brands: ["GM", "NGK"], base: 90000 },
  { cat: "remen", uz: "GRM remeni", ru: "Ремень ГРМ", fits: ["gentra", "spark"], brands: ["GM", "Gates"], base: 180000 },
  { cat: "remen", uz: "Generator remeni", ru: "Ремень генератора", fits: L2C, brands: ["GM", "Gates"], base: 95000 },
  { cat: "remen", uz: "GRM remeni", ru: "Ремень ГРМ", fits: ["damas"], brands: ["GM", "Gates"], base: 120000 },
  { cat: "amortizator", uz: "Old amortizator (stoyka)", ru: "Амортизатор передний (стойка)", fits: ["cobalt"], pos: "old", brands: ["GM", "Kayaba"], base: 480000 },
  { cat: "amortizator", uz: "Old amortizator (stoyka)", ru: "Амортизатор передний (стойка)", fits: ["nexia-3"], pos: "old", brands: ["GM", "Kayaba"], base: 450000 },
  { cat: "amortizator", uz: "Orqa amortizator", ru: "Амортизатор задний", fits: L2C, pos: "orqa", brands: ["GM", "Kayaba"], base: 320000 },
  { cat: "amortizator", uz: "Old amortizator", ru: "Амортизатор передний", fits: ["damas"], pos: "old", brands: ["GM", "Kayaba"], base: 260000 },
  { cat: "sharovoy", uz: "Sharovoy opora", ru: "Шаровая опора", fits: L2C, brands: ["GM", "Hi-Q"], base: 110000 },
  { cat: "sharovoy", uz: "Rul uchligi (nakonechnik)", ru: "Наконечник рулевой", fits: L2C, brands: ["GM", "Hi-Q"], base: 85000 },
  { cat: "akkumulyator", uz: "Akkumulyator 60 Ah", ru: "Аккумулятор 60 Ач", fits: [...L2C, "gentra"], brands: ["Varta", "Bosch"], base: 1150000, specs: { "Sig'im": "60 Ah", "Tok": "540 A" } },
  { cat: "akkumulyator", uz: "Akkumulyator 45 Ah", ru: "Аккумулятор 45 Ач", fits: ["spark", "damas"], brands: ["Varta", "Bosch"], base: 890000, specs: { "Sig'im": "45 Ah", "Tok": "400 A" } },
  { cat: "lampa", uz: "Fara lampasi H4", ru: "Лампа фары H4", fits: [...L2C, "spark", "damas"], brands: ["Philips", "Bosch"], base: 60000 },
  { cat: "lampa", uz: "Fara lampasi H7", ru: "Лампа фары H7", fits: ["gentra"], brands: ["Philips", "Bosch"], base: 65000 },
];

const SELLERS = [
  { shopName: "Avto Detal Sergeli", address: "Toshkent, Sergeli avtobozori, 3-qator", rating: "4.8", verified: true, delivers: true },
  { shopName: "Malika Zapchast", address: "Toshkent, Malika bozori, B-12", rating: "4.6", verified: true, delivers: false },
  { shopName: "Chevrolet Qismlar Markazi", address: "Toshkent, Chilonzor, Bunyodkor 18", rating: "4.9", verified: true, delivers: true },
  { shopName: "Damas Ustaxona", address: "Toshkent, Yunusobod, 4-kvartal", rating: "4.3", verified: false, delivers: false },
];

// Deterministik "tasodif" — seed har safar bir xil natija beradi
let r = 42;
const rand = () => ((r = (r * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const round = (n: number) => Math.round(n / 1000) * 1000;

async function main() {
  for (const t of ["part_requests","order_status_log","order_items","orders","import_rows","promotions","offers","sellers","user_garage","users","part_crossrefs","part_fitments","parts","brands","categories","modifications","generations","models","makes"]) {
    await client.query(`TRUNCATE TABLE "${t}" RESTART IDENTITY CASCADE;`);
  }

  const [chevy] = await db.insert(s.makes).values({ name: "Chevrolet", slug: "chevrolet" }).returning();
  const modsByModel = new Map<string, number[]>();
  for (const v of VEHICLES) {
    const [m] = await db.insert(s.models).values({ makeId: chevy.id, name: v.model, slug: v.slug }).returning();
    const ids: number[] = [];
    for (const g of v.gens) {
      const [gen] = await db.insert(s.generations).values({ modelId: m.id, name: g.name, yearFrom: g.from, yearTo: g.to }).returning();
      for (const [engine, fuel, transmission, powerHp] of g.mods) {
        const [mod] = await db.insert(s.modifications).values({ generationId: gen.id, engine, fuel, transmission, powerHp }).returning();
        ids.push(mod.id);
      }
    }
    modsByModel.set(v.slug, ids);
  }

  const catIds = new Map<string, number>();
  for (const [slug, nameUz, nameRu, parent] of CATEGORIES) {
    const [c] = await db.insert(s.categories).values({ slug, nameUz, nameRu, parentId: parent ? catIds.get(parent)! : null }).returning();
    catIds.set(slug, c.id);
  }

  const brandIds = new Map<string, number>();
  for (const [name, country, isOem] of BRANDS) {
    const [b] = await db.insert(s.brands).values({ name, country, isOem }).returning();
    brandIds.set(name, b.id);
  }

  // Demo hisoblar (faqat lokal dev kirish orqali): sotuvchi 1-do'konga bog'langan, admin
  const [demoSeller] = await db.insert(s.users).values({ name: "Demo sotuvchi", role: "seller" }).returning();
  await db.insert(s.users).values({ name: "Demo admin", role: "admin" });
  const sellerRows = await db
    .insert(s.sellers)
    .values(SELLERS.map((x, i) => ({ ...x, userId: i === 0 ? demoSeller.id : null, phone: `+99890000000${i + 2}` })))
    .returning();

  let partCount = 0, offerCount = 0, n = 1000;
  for (const t of TEMPLATES) {
    const group: number[] = [];
    for (const [i, brand] of t.brands.entries()) {
      const [p] = await db.insert(s.parts).values({
        categoryId: catIds.get(t.cat)!,
        brandId: brandIds.get(brand)!,
        partNumber: `DEMO-${brand.toUpperCase().replace(/[^A-Z]/g, "")}-${n++}`,
        nameUz: t.uz,
        nameRu: t.ru,
        specs: t.specs ?? null,
      }).returning();
      group.push(p.id);
      partCount++;

      const fitRows = t.fits.flatMap((slug) => modsByModel.get(slug)!.map((modificationId) => ({
        partId: p.id, modificationId, position: t.pos ?? null,
        source: (i === 0 ? "katalog" : rand() > 0.3 ? "admin" : "sotuvchi") as "katalog" | "admin" | "sotuvchi",
        verified: i === 0 || rand() > 0.25,
      })));
      await db.insert(s.partFitments).values(fitRows);

      // Original qimmatroq, analoglar arzonroq; har bir qismga 1–4 sotuvchi
      const priceBase = t.base * (i === 0 ? 1 : 0.65 + rand() * 0.25);
      const sellersFor = sellerRows.filter(() => rand() > 0.35);
      for (const sel of sellersFor.length ? sellersFor : [sellerRows[0]]) {
        await db.insert(s.offers).values({
          partId: p.id, sellerId: sel.id,
          price: round(priceBase * (0.92 + rand() * 0.18)),
          stock: Math.floor(rand() * 20),
          condition: "yangi",
          deliveryDays: sel.delivers ? 1 + Math.floor(rand() * 2) : null,
        });
        offerCount++;
      }
      // B/u takliflar — ba'zi qimmat qismlar uchun
      if (["amortizator", "akkumulyator", "tormoz-disk"].includes(t.cat) && rand() > 0.5) {
        await db.insert(s.offers).values({ partId: p.id, sellerId: sellerRows[3].id, price: round(priceBase * 0.45), stock: 1, condition: rand() > 0.5 ? "bu_a" : "bu_b" });
        offerCount++;
      }
    }
    // Shu shablondagi hamma brendlar bir-biriga analog
    for (const a of group) for (const b of group) if (a !== b) await db.insert(s.partCrossrefs).values({ partId: a, analogPartId: b });
  }

  // TOP namunasi: birinchi taklif 7 kunga ko'tarilgan
  const [firstOffer] = await db.select().from(s.offers).limit(1);
  const now = new Date();
  await db.insert(s.promotions).values({ offerId: firstOffer.id, type: "top", startsAt: now, endsAt: new Date(now.getTime() + 7 * 864e5) });

  console.log(`✓ Seed: ${VEHICLES.length} model, ${partCount} qism, ${offerCount} taklif, ${sellerRows.length} sotuvchi`);
  await client.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
