"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Car } from "lucide-react";
import type { VehicleOption } from "@/lib/queries";

type Labels = { title: string; model: string; modification: string; choose: string; show: string };

export function VehiclePicker({
  lang,
  vehicles,
  labels,
  initialModelId,
  initialModId,
}: {
  lang: string;
  vehicles: VehicleOption[];
  labels: Labels;
  initialModelId?: number;
  initialModId?: number;
}) {
  const router = useRouter();
  const [modelId, setModelId] = useState<number | "">(initialModelId ?? "");
  const [modId, setModId] = useState<number | "">(initialModId ?? "");
  const mods = vehicles.find((v) => v.modelId === modelId)?.mods ?? [];

  const selectCls =
    "h-13 w-full rounded-md border-[1.5px] bg-card px-3 text-base text-foreground outline-none focus:border-primary disabled:opacity-50";

  return (
    <form
      className="rounded-t-lg border-t-[6px] border-signal bg-card p-5 text-foreground sm:p-7"
      onSubmit={(e) => {
        e.preventDefault();
        if (modId) {
          document.cookie = `garage=${modId}; path=/; max-age=31536000; samesite=lax`;
          router.push(`/${lang}?mod=${modId}`);
        }
      }}
    >
      <p className="mb-3 flex items-center gap-2 font-semibold">
        <Car className="size-5" aria-hidden /> {labels.title}
      </p>
      <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto]">
        <label className="grid gap-1.5 text-sm font-semibold text-muted-foreground">
          {labels.model}
          <select
            className={selectCls}
            value={modelId}
            onChange={(e) => {
              setModelId(e.target.value ? Number(e.target.value) : "");
              setModId("");
            }}
          >
            <option value="">Chevrolet — {labels.choose}</option>
            {vehicles.map((v) => (
              <option key={v.modelId} value={v.modelId}>
                Chevrolet {v.model}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-semibold text-muted-foreground">
          {labels.modification}
          <select
            className={selectCls}
            value={modId}
            disabled={!modelId}
            onChange={(e) => setModId(e.target.value ? Number(e.target.value) : "")}
          >
            <option value="">{labels.choose}</option>
            {mods.map((m) => (
              <option key={m.id} value={m.id}>
                {m.years} · {m.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={!modId}
          className="h-13 self-end rounded-md bg-primary px-6 font-semibold text-primary-foreground transition hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {labels.show}
        </button>
      </div>
    </form>
  );
}
