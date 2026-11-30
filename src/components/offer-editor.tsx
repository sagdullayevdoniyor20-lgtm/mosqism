"use client";

import { useActionState } from "react";
import { Check } from "lucide-react";
import { updateOffer, type OfferState } from "@/app/actions/seller";

/** Narx va qoldiqni joyida tahrirlash. */
export function OfferEditor({
  offerId,
  price,
  stock,
  labels,
}: {
  offerId: number;
  price: number;
  stock: number;
  labels: { price: string; stock: string; save: string; saved: string };
}) {
  const [state, action, pending] = useActionState<OfferState, FormData>(updateOffer, null);
  const input = "h-9 rounded-md border bg-background px-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="offerId" value={offerId} />
      <input name="price" type="number" min={1000} step={1000} defaultValue={price} aria-label={labels.price} className={`${input} w-28`} />
      <input name="stock" type="number" min={0} max={10000} defaultValue={stock} aria-label={labels.stock} className={`${input} w-20`} />
      <button disabled={pending} className="h-9 rounded-md border px-3 text-sm font-medium hover:border-primary hover:text-primary disabled:opacity-50">
        {labels.save}
      </button>
      {state?.ok && (
        <span className="inline-flex items-center gap-1 text-xs text-success">
          <Check className="size-3.5" aria-hidden /> {labels.saved}
        </span>
      )}
      {state && !state.ok && <span className="text-xs text-red-600">!</span>}
    </form>
  );
}
