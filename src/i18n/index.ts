import "server-only";

export const locales = ["uz", "ru"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "uz";

const dictionaries = {
  uz: () => import("./dictionaries/uz.json").then((m) => m.default),
  ru: () => import("./dictionaries/ru.json").then((m) => m.default),
};

export type Dictionary = Awaited<ReturnType<(typeof dictionaries)["uz"]>>;

export const hasLocale = (l: string): l is Locale => (locales as readonly string[]).includes(l);
export const getDictionary = (l: Locale): Promise<Dictionary> => dictionaries[l]();
