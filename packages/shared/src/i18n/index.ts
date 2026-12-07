import en from "./en.json";
import ur from "./ur.json";

export type Locale = "en" | "ur";
export const locales: Locale[] = ["en", "ur"];
export type MessageKey = keyof typeof en;
const dict: Record<Locale, Record<string, string>> = { en, ur };

export const isRtl = (l: Locale) => l === "ur";
export const otherLocale = (l: Locale): Locale => (l === "en" ? "ur" : "en");

/** Unicode isolates keep phone numbers/amounts left-to-right inside Urdu text. */
export const ltr = (s: string) => `⁦${s}⁩`;

export function translate(locale: Locale, key: MessageKey, vars: Record<string, string | number> = {}): string {
  const raw = dict[locale][key] ?? dict.en[key] ?? key;
  return raw.replace(/\{\{(\w+)\}\}/g, (_, k) => {
    const v = String(vars[k] ?? "");
    return locale === "ur" && /[\d]/.test(v) ? ltr(v) : v;
  });
}
export type TFn = (key: MessageKey, vars?: Record<string, string | number>) => string;
export const makeT = (locale: Locale): TFn => (key, vars) => translate(locale, key, vars);
