import "server-only";
import { cookies } from "next/headers";

/** "Mening garajim": tanlangan modifikatsiya ID (cookie). Dinamik — Suspense ichida chaqiring. */
export async function getGarageModId(override?: string | string[]): Promise<number | null> {
  const fromQuery = Number(typeof override === "string" ? override : NaN);
  if (Number.isInteger(fromQuery) && fromQuery > 0) return fromQuery;
  const fromCookie = Number((await cookies()).get("garage")?.value ?? NaN);
  return Number.isInteger(fromCookie) && fromCookie > 0 ? fromCookie : null;
}
