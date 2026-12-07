import { ltr, type Locale } from "./i18n";
/** "Rs 1,250" in English, "1,250 روپے" in Urdu. Western digits in both. */
export function formatMoney(amount: number, locale: Locale): string {
  const n = Math.round(amount).toLocaleString("en-US");
  return locale === "ur" ? `${ltr(n)} روپے` : `Rs ${n}`;
}
