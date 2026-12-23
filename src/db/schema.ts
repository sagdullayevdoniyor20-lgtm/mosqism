import {
  pgTable,
  pgEnum,
  serial,
  integer,
  text,
  boolean,
  timestamp,
  jsonb,
  numeric,
  primaryKey,
  uniqueIndex,
  index,
  bigint,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

// ── Enumlar ──────────────────────────────────────────────
export const fuelEnum = pgEnum("fuel", ["benzin", "metan", "propan", "dizel", "elektr"]);
export const transmissionEnum = pgEnum("transmission", ["MT", "AT", "CVT"]);
export const conditionEnum = pgEnum("condition", ["yangi", "bu_a", "bu_b", "bu_c"]);
export const positionEnum = pgEnum("position", ["old", "orqa", "chap", "ong", "old_chap", "old_ong", "orqa_chap", "orqa_ong"]);
export const fitmentSourceEnum = pgEnum("fitment_source", ["katalog", "admin", "sotuvchi"]);
export const roleEnum = pgEnum("role", ["buyer", "seller", "admin"]);
export const orderStatusEnum = pgEnum("order_status", ["yangi", "tasdiqlandi", "yigilmoqda", "yolda", "tayyor", "yetkazildi", "bekor"]);
export const deliveryEnum = pgEnum("delivery", ["olib_ketish", "sotuvchi_yetkazadi"]);
export const paymentMethodEnum = pgEnum("payment_method", ["naqd", "click", "payme"]);
export const paymentStatusEnum = pgEnum("payment_status", ["kutilmoqda", "tolandi", "qaytarildi"]);
export const promoTypeEnum = pgEnum("promo_type", ["top", "banner"]);
export const requestStatusEnum = pgEnum("request_status", ["ochiq", "javob_berildi", "yopildi"]);
export const importStatusEnum = pgEnum("import_status", ["kutilmoqda", "boglandi", "boglanmadi", "otkazildi"]);

const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();

// ── Mashinalar ierarxiyasi ───────────────────────────────
export const makes = pgTable("makes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
});

export const models = pgTable("models", {
  id: serial("id").primaryKey(),
  makeId: integer("make_id").notNull().references(() => makes.id),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
});

export const generations = pgTable("generations", {
  id: serial("id").primaryKey(),
  modelId: integer("model_id").notNull().references(() => models.id),
  name: text("name").notNull(),
  yearFrom: integer("year_from").notNull(),
  yearTo: integer("year_to"), // null = hozirgacha
});

export const modifications = pgTable("modifications", {
  id: serial("id").primaryKey(),
  generationId: integer("generation_id").notNull().references(() => generations.id),
  engine: text("engine").notNull(), // "1.5 L2C"
  fuel: fuelEnum("fuel").notNull(),
  transmission: transmissionEnum("transmission").notNull(),
  powerHp: integer("power_hp"),
});

// ── Katalog ──────────────────────────────────────────────
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  parentId: integer("parent_id").references((): AnyPgColumn => categories.id),
  slug: text("slug").notNull().unique(),
  nameUz: text("name_uz").notNull(),
  nameRu: text("name_ru").notNull(),
  icon: text("icon"),
});

export const brands = pgTable("brands", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  country: text("country"),
  isOem: boolean("is_oem").default(false).notNull(),
});

export const parts = pgTable(
  "parts",
  {
    id: serial("id").primaryKey(),
    categoryId: integer("category_id").notNull().references(() => categories.id),
    brandId: integer("brand_id").notNull().references(() => brands.id),
    partNumber: text("part_number").notNull(),
    nameUz: text("name_uz").notNull(),
    nameRu: text("name_ru").notNull(),
    description: text("description"),
    specs: jsonb("specs").$type<Record<string, string>>(),
    images: text("images").array(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("parts_brand_number_uq").on(t.brandId, t.partNumber)],
);

// ⭐ Moslik — asosiy jadval
export const partFitments = pgTable(
  "part_fitments",
  {
    partId: integer("part_id").notNull().references(() => parts.id, { onDelete: "cascade" }),
    modificationId: integer("modification_id").notNull().references(() => modifications.id),
    position: positionEnum("position"),
    note: text("note"),
    source: fitmentSourceEnum("source").notNull().default("admin"),
    verified: boolean("verified").notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.partId, t.modificationId] }), index("fit_mod_idx").on(t.modificationId)],
);

export const partCrossrefs = pgTable(
  "part_crossrefs",
  {
    partId: integer("part_id").notNull().references(() => parts.id, { onDelete: "cascade" }),
    analogPartId: integer("analog_part_id").notNull().references(() => parts.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.partId, t.analogPartId] })],
);

// ── Foydalanuvchilar ─────────────────────────────────────
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  telegramId: bigint("telegram_id", { mode: "number" }).unique(),
  googleSub: text("google_sub").unique(), // Google hisobining doimiy ID'si (id_token "sub")
  email: text("email"), // Google bergan email — faqat ko'rsatish uchun, kirish kaliti emas
  phone: text("phone"),
  name: text("name").notNull(),
  role: roleEnum("role").notNull().default("buyer"),
  createdAt: createdAt(),
});

export const userGarage = pgTable("user_garage", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  modificationId: integer("modification_id").notNull().references(() => modifications.id),
  nickname: text("nickname"),
  vin: text("vin"),
  isDefault: boolean("is_default").notNull().default(false),
});

// ── Bozor ────────────────────────────────────────────────
export const sellers = pgTable("sellers", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  shopName: text("shop_name").notNull(),
  phone: text("phone"),
  address: text("address"),
  lat: numeric("lat"),
  lng: numeric("lng"),
  rating: numeric("rating", { precision: 2, scale: 1 }),
  verified: boolean("verified").notNull().default(false),
  delivers: boolean("delivers").notNull().default(false),
  demo: boolean("demo").notNull().default(false), // namuna do'kon: e'lonlari sotilmaydi
});

export const offers = pgTable(
  "offers",
  {
    id: serial("id").primaryKey(),
    partId: integer("part_id").notNull().references(() => parts.id),
    sellerId: integer("seller_id").notNull().references(() => sellers.id),
    price: integer("price").notNull(), // so'm
    stock: integer("stock").notNull().default(0),
    condition: conditionEnum("condition").notNull().default("yangi"),
    deliveryDays: integer("delivery_days"),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("offers_part_idx").on(t.partId)],
);

export const promotions = pgTable("promotions", {
  id: serial("id").primaryKey(),
  offerId: integer("offer_id").notNull().references(() => offers.id, { onDelete: "cascade" }),
  type: promoTypeEnum("type").notNull().default("top"),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  price: integer("price").notNull().default(0),
});

export const importRows = pgTable("import_rows", {
  id: serial("id").primaryKey(),
  sellerId: integer("seller_id").notNull().references(() => sellers.id),
  raw: jsonb("raw").notNull(),
  matchedPartId: integer("matched_part_id").references(() => parts.id),
  status: importStatusEnum("status").notNull().default("kutilmoqda"),
  createdAt: createdAt(),
});

// ── Buyurtmalar ──────────────────────────────────────────
export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  modificationId: integer("modification_id").references(() => modifications.id), // qaysi mashina uchun
  status: orderStatusEnum("status").notNull().default("yangi"),
  total: integer("total").notNull(),
  delivery: deliveryEnum("delivery").notNull(),
  address: text("address"),
  paymentMethod: paymentMethodEnum("payment_method").notNull().default("naqd"),
  paymentStatus: paymentStatusEnum("payment_status").notNull().default("kutilmoqda"),
  createdAt: createdAt(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  offerId: integer("offer_id").notNull().references(() => offers.id),
  sellerId: integer("seller_id").notNull().references(() => sellers.id),
  qty: integer("qty").notNull(),
  price: integer("price").notNull(),
  status: orderStatusEnum("status").notNull().default("yangi"),
});

export const orderStatusLog = pgTable("order_status_log", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  status: orderStatusEnum("status").notNull(),
  byUserId: integer("by_user_id").references(() => users.id),
  at: createdAt(),
});

export const partRequests = pgTable("part_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  modificationId: integer("modification_id").references(() => modifications.id),
  text: text("text").notNull(),
  photo: text("photo"),
  status: requestStatusEnum("status").notNull().default("ochiq"),
  createdAt: createdAt(),
});

// Bot orqali kirish: sayt token yaratadi (cookie'da), bot tasdiqlaganda user_id yoziladi
export const loginTokens = pgTable("login_tokens", {
  tokenHash: text("token_hash").primaryKey(), // sha256(token)
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
  usedAt: timestamp("used_at", { withTimezone: true }),
});
