"use client";

import { useActionState, useState } from "react";
import { placeOrder, type CheckoutState } from "@/app/actions/order";
import type { Dictionary } from "@/i18n";
import { cn } from "@/lib/utils";

export function CheckoutForm({
  lang,
  t,
  allDeliver,
  defaultPhone,
}: {
  lang: string;
  t: Dictionary["checkout"];
  allDeliver: boolean;
  defaultPhone: string;
}) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder, null);
  const [delivery, setDelivery] = useState(state?.fields?.delivery ?? "olib_ketish");
  const err = state?.error;
  const input =
    "h-11 w-full rounded-lg border bg-background px-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";
  const radio = (active: boolean, disabled = false) =>
    cn(
      "flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm",
      active && "border-primary bg-accent",
      disabled && "cursor-not-allowed opacity-50",
    );

  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="lang" value={lang} />

      {err && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-600">
          {t.errors[err]}
        </p>
      )}

      <label className="grid gap-1.5 text-sm font-medium">
        {t.phone}
        <input
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          defaultValue={state?.fields?.phone ?? defaultPhone}
          placeholder={t.phonePh}
          aria-invalid={err === "phone"}
          className={cn(input, err === "phone" && "border-red-500")}
        />
      </label>

      <fieldset className="grid gap-2">
        <legend className="mb-1.5 text-sm font-medium">{t.delivery}</legend>
        <label className={radio(delivery === "olib_ketish")}>
          <input type="radio" name="delivery" value="olib_ketish" checked={delivery === "olib_ketish"} onChange={() => setDelivery("olib_ketish")} className="accent-primary" />
          {t.pickup}
        </label>
        <label className={radio(delivery === "sotuvchi_yetkazadi", !allDeliver)}>
          <input
            type="radio"
            name="delivery"
            value="sotuvchi_yetkazadi"
            disabled={!allDeliver}
            checked={delivery === "sotuvchi_yetkazadi"}
            onChange={() => setDelivery("sotuvchi_yetkazadi")}
            className="accent-primary"
          />
          {t.sellerDelivery}
          {!allDeliver && <span className="text-xs text-muted-foreground">· {t.sellerDeliveryNo}</span>}
        </label>
      </fieldset>

      {delivery === "sotuvchi_yetkazadi" && (
        <label className="grid gap-1.5 text-sm font-medium">
          {t.address}
          <textarea
            name="address"
            rows={2}
            maxLength={300}
            defaultValue={state?.fields?.address}
            placeholder={t.addressPh}
            aria-invalid={err === "address"}
            className={cn(input, "h-auto py-2", err === "address" && "border-red-500")}
          />
        </label>
      )}

      <fieldset className="grid gap-2">
        <legend className="mb-1.5 text-sm font-medium">{t.payment}</legend>
        {(["naqd", "click", "payme"] as const).map((p) => (
          <label key={p} className={radio(false)}>
            <input type="radio" name="payment" value={p} defaultChecked={(state?.fields?.payment ?? "naqd") === p} className="accent-primary" />
            {p === "naqd" ? t.cash : p === "click" ? t.click : t.payme}
          </label>
        ))}
      </fieldset>

      <p className="text-xs text-muted-foreground">{t.splitNote}</p>

      <button
        type="submit"
        disabled={pending}
        className="h-12 w-full rounded-lg bg-primary font-semibold text-primary-foreground transition hover:bg-primary/85 disabled:opacity-60"
      >
        {pending ? t.sending : t.submit}
      </button>
    </form>
  );
}
