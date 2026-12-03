"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Check, ShoppingCart } from "lucide-react";
import { addToCart } from "@/app/actions/cart";

export function AddToCart({
  offerId,
  disabled,
  lang,
  labels,
}: {
  offerId: number;
  disabled: boolean;
  lang: string;
  labels: { add: string; added: string; unavailable: string; goToCart: string };
}) {
  const [state, action, pending] = useActionState(addToCart, null);

  if (disabled)
    return <span className="text-xs text-muted-foreground">{labels.unavailable}</span>;

  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="offerId" value={offerId} />
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/85 disabled:opacity-60"
      >
        {state?.ok ? <Check className="size-4" aria-hidden /> : <ShoppingCart className="size-4" aria-hidden />}
        {state?.ok ? labels.added : labels.add}
      </button>
      {state?.ok && (
        <Link href={`/${lang}/savat`} className="text-xs font-medium text-primary hover:underline">
          {labels.goToCart} →
        </Link>
      )}
    </form>
  );
}
