"use client";

import { useActionState, type ReactNode } from "react";
import { createListing, registerShop } from "@/app/actions/listing";
import type { ListingOptions } from "@/lib/listing";
import type { Dictionary } from "@/i18n";

type T = Dictionary["listing"];

const input =
  "h-12 w-full rounded-md border-[1.5px] bg-card px-3 text-base outline-none focus:border-primary aria-invalid:border-red-600";
const label = "mb-1.5 block text-sm font-semibold text-muted-foreground";
const box = "space-y-4 rounded-lg border-2 bg-card p-5 sm:p-6";

function Legend({ n, children }: { n: number; children: ReactNode }) {
  return (
    <legend className="flex items-center gap-2.5 px-1.5 text-lg font-semibold">
      <span className="inline-flex size-7 items-center justify-center rounded bg-signal font-heading text-xl font-bold text-signal-foreground">
        {n}
      </span>
      {children}
    </legend>
  );
}

function Err({ show, text }: { show: boolean; text: string }) {
  return show ? (
    <p role="alert" className="mt-1 text-sm text-red-600">
      {text}
    </p>
  ) : null;
}

export function ShopForm({ lang, t }: { lang: string; t: T }) {
  const [state, action, pending] = useActionState(registerShop, null);
  const f = state?.fields ?? {};
  const e = state?.error;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="lang" value={lang} />
      <div>
        <label htmlFor="shopName" className={label}>{t.shopName}</label>
        <input id="shopName" name="shopName" required maxLength={80} defaultValue={f.shopName} placeholder={t.shopNamePh} className={input} aria-invalid={e === "shopName"} />
        <Err show={e === "shopName"} text={t.errors.shopName} />
      </div>
      <div>
        <label htmlFor="phone" className={label}>{t.phone}</label>
        <input id="phone" name="phone" type="tel" inputMode="tel" required defaultValue={f.phone} placeholder="+998 90 123 45 67" className={input} aria-invalid={e === "phone"} />
        <Err show={e === "phone"} text={t.errors.phone} />
      </div>
      <div>
        <label htmlFor="address" className={label}>{t.address}</label>
        <input id="address" name="address" required maxLength={200} defaultValue={f.address} placeholder={t.addressPh} className={input} aria-invalid={e === "address"} />
        <Err show={e === "address"} text={t.errors.address} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="delivers" value="1" className="size-4 accent-primary" /> {t.delivers}
      </label>
      <Err show={e === "auth" || e === "role"} text={e === "auth" || e === "role" ? t.errors[e] : ""} />
      <button disabled={pending} className="h-13 w-full rounded-md bg-primary text-base font-semibold text-primary-foreground hover:bg-primary/85 disabled:opacity-60">
        {t.shopSubmit}
      </button>
    </form>
  );
}

export function ListingForm({
  lang,
  t,
  options,
  conditions,
}: {
  lang: string;
  t: T;
  options: ListingOptions;
  conditions: Record<string, string>;
}) {
  const [state, action, pending] = useActionState(createListing, null);
  const f = (state?.fields ?? {}) as Record<string, string | string[] | undefined>;
  const e = state?.error;
  const v = (k: string) => (typeof f[k] === "string" ? (f[k] as string) : undefined);
  const chosen = new Set(Array.isArray(f.models) ? f.models : []);
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="lang" value={lang} />
      <fieldset className={box}>
        <Legend n={1}>{t.steps.car}</Legend>
        <div className="flex flex-wrap gap-2">
          {options.models.map((m) => (
            <label key={m.id} className="cursor-pointer">
              <input type="checkbox" name="models" value={m.id} defaultChecked={chosen.has(String(m.id))} className="peer sr-only" />
              <span className="inline-block rounded-full border-[1.5px] px-4 py-2.5 text-sm font-medium peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40">
                {m.name}
              </span>
            </label>
          ))}
        </div>
        <Err show={e === "models"} text={t.errors.models} />
      </fieldset>

      <fieldset className={box}>
      <Legend n={2}>{t.steps.part}</Legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="categoryId" className={label}>{t.category}</label>
          <select id="categoryId" name="categoryId" required defaultValue={v("categoryId") ?? ""} className={input} aria-invalid={e === "category"}>
            <option value="" disabled>{t.choose}</option>
            {options.categories.map((c) => (
              <option key={c.id} value={c.id}>{lang === "ru" ? c.nameRu : c.nameUz}</option>
            ))}
          </select>
          <Err show={e === "category"} text={t.errors.category} />
        </div>
        <div>
          <label htmlFor="brand" className={label}>{t.brand}</label>
          <input id="brand" name="brand" required maxLength={40} defaultValue={v("brand")} placeholder={t.brandPh} className={input} aria-invalid={e === "brand"} />
          <Err show={e === "brand"} text={t.errors.brand} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="nameUz" className={label}>{t.nameUz}</label>
          <input id="nameUz" name="nameUz" required maxLength={120} defaultValue={v("nameUz")} placeholder={t.nameUzPh} className={input} aria-invalid={e === "name"} />
          <Err show={e === "name"} text={t.errors.name} />
        </div>
        <div>
          <label htmlFor="nameRu" className={label}>{t.nameRu}</label>
          <input id="nameRu" name="nameRu" maxLength={120} defaultValue={v("nameRu")} className={input} />
        </div>
      </div>

      <div>
        <label htmlFor="partNumber" className={label}>{t.partNumber}</label>
        <input id="partNumber" name="partNumber" required maxLength={40} defaultValue={v("partNumber")} className={`${input} font-mono uppercase`} aria-invalid={e === "partNumber"} aria-describedby="pn-hint" />
        <p id="pn-hint" className="mt-2 rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground">{t.partNumberHint}</p>
        <Err show={e === "partNumber"} text={t.errors.partNumber} />
      </div>
      </fieldset>

      <fieldset className={box}>
      <Legend n={3}>{t.steps.price}</Legend>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="price" className={label}>{t.price}</label>
          <input id="price" name="price" inputMode="numeric" required defaultValue={v("price")} placeholder="150 000" className={input} aria-invalid={e === "price"} />
          <Err show={e === "price"} text={t.errors.price} />
        </div>
        <div>
          <label htmlFor="stock" className={label}>{t.stock}</label>
          <input id="stock" name="stock" type="number" min={0} max={10000} defaultValue={v("stock") ?? "1"} className={input} aria-invalid={e === "stock"} />
          <Err show={e === "stock"} text={t.errors.stock} />
        </div>
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="condition" className={label}>{t.condition}</label>
          <select id="condition" name="condition" defaultValue={v("condition") ?? "yangi"} className={input}>
            {Object.entries(conditions).map(([k, name]) => (
              <option key={k} value={k}>{name}</option>
            ))}
          </select>
        </div>
      </div>

      </fieldset>

      <p className="text-sm text-muted-foreground">{t.fitNote}</p>
      <button disabled={pending} className="h-13 w-full rounded-md bg-primary text-base font-semibold text-primary-foreground hover:bg-primary/85 disabled:opacity-60">
        {pending ? t.submitting : t.submit}
      </button>
    </form>
  );
}
