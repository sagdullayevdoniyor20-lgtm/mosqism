import type { Dictionary } from "@/i18n";
import { cn } from "@/lib/utils";

type Status = keyof Dictionary["orders"]["status"];
type PayStatus = keyof Dictionary["orders"]["payStatus"];

const STATUS_CLS: Record<Status, string> = {
  yangi: "bg-blue-50 text-blue-700",
  tasdiqlandi: "bg-accent text-accent-foreground",
  yigilmoqda: "bg-accent text-accent-foreground",
  yolda: "bg-accent text-accent-foreground",
  tayyor: "bg-success-soft text-success",
  yetkazildi: "bg-success-soft text-success",
  bekor: "bg-muted text-muted-foreground",
};

export function StatusBadge({ status, t }: { status: Status; t: Dictionary }) {
  return <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS_CLS[status])}>{t.orders.status[status]}</span>;
}

export function PayBadge({ status, t }: { status: PayStatus; t: Dictionary }) {
  const cls = status === "tolandi" ? "bg-success-soft text-success" : status === "qaytarildi" ? "bg-muted text-muted-foreground" : "bg-amber-100 text-amber-700";
  return <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", cls)}>{t.orders.payStatus[status]}</span>;
}
