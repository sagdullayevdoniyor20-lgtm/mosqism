/** 185000 → "185 000" */
export const fmtPrice = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export function carLabel(
  m: { make?: string; model: string; from: number; to: number | null; engine: string; tr: string },
  nowLabel: string,
) {
  return `${m.make ? m.make + " " : ""}${m.model} ${m.from}–${m.to ?? nowLabel} · ${m.engine} ${m.tr}`;
}
