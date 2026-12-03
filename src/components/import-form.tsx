"use client";

import { useActionState } from "react";
import { FileUp } from "lucide-react";
import { importPriceList, type ImportState } from "@/app/actions/seller";
import type { Dictionary } from "@/i18n";

export function ImportForm({ t }: { t: Dictionary["seller"]["import"] }) {
  const [state, action, pending] = useActionState<ImportState, FormData>(importPriceList, null);
  return (
    <form action={action} className="space-y-4">
      <label className="grid gap-1.5 text-sm font-medium">
        {t.file}
        <input
          type="file"
          name="file"
          accept=".csv,text/csv"
          required
          className="rounded-lg border p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-3 file:py-1.5 file:font-medium file:text-accent-foreground"
        />
      </label>
      <button
        disabled={pending}
        className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/85 disabled:opacity-60"
      >
        <FileUp className="size-4" aria-hidden /> {pending ? t.sending : t.submit}
      </button>
      {state && "error" in state && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {t.errors[state.error]}
        </p>
      )}
      {state && "result" in state && (
        <p role="status" className="rounded-lg bg-success-soft p-3 text-sm font-medium text-success">
          {t.result
            .replace("{updated}", String(state.result.updated))
            .replace("{created}", String(state.result.created))
            .replace("{unmatched}", String(state.result.unmatched))
            .replace("{invalid}", String(state.result.invalid))}
        </p>
      )}
    </form>
  );
}
