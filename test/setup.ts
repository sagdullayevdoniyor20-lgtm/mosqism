/**
 * Next.js runtime'ini testda almashtirish:
 * - next/cache: cacheLife/cacheTag/updateTag — hech narsa qilmaydi ("use cache" direktivasi Next kompilyatorisiz oddiy satr)
 * - next/headers: xotiradagi cookie idishi (test/helpers.ts → cookieJar)
 * - next/navigation: redirect() → RedirectError (test uni ushlaydi)
 */
import { vi } from "vitest";
import { afterQueue, cookieJar, RedirectError } from "./helpers";

vi.mock("next/cache", () => ({
  cacheLife: () => {},
  cacheTag: () => {},
  updateTag: () => {},
  revalidateTag: () => {},
  revalidatePath: () => {},
}));

// after(): callback navbatga qo'yiladi, test runAfter() bilan ishga tushiradi
vi.mock("next/server", () => ({ connection: async () => {}, after: (fn: () => unknown) => void afterQueue.push(fn) }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (cookieJar.has(name) ? { name, value: cookieJar.get(name)! } : undefined),
    set: (name: string, value: string) => void cookieJar.set(name, value),
    delete: (name: string) => void cookieJar.delete(name),
    has: (name: string) => cookieJar.has(name),
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new RedirectError(url);
  },
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
