import type { Category, Product, Stop, Tier, UnitCode } from "./domain";
/** DEV-ONLY sample data (Figma names/prices are fake). Real products, units and photos come from the backend. */
const u = (code: UnitCode, step: number, min: number, hh: number): Product["units"][number] =>
  ({ code, step, min, prices: { household: hh, business: Math.round(hh * 0.92), vip: Math.round(hh * 0.86) } });
const p = (id: string, nameEn: string, nameUr: string, category: Category, units: Product["units"], inStock = true): Product => ({ id, nameEn, nameUr, category, units, inStock });
export const sampleProducts: Product[] = [
  p("tomato", "Tomato", "ٹماٹر", "sabzi", [u("kg", 0.5, 0.5, 120), u("peti", 1, 1, 2600)]),
  p("onion", "Onion", "پیاز", "sabzi", [u("kg", 0.5, 1, 90), u("bori", 1, 1, 4200)]),
  p("potato", "Potato", "آلو", "sabzi", [u("kg", 0.5, 1, 80), u("bori", 1, 1, 3600)]),
  p("okra", "Okra", "بھنڈی", "sabzi", [u("kg", 0.5, 0.5, 260)]),
  p("banana", "Banana", "کیلا", "fruit", [u("dozen", 1, 1, 220)]),
  p("apple", "Apple", "سیب", "fruit", [u("kg", 0.5, 1, 320), u("peti", 1, 1, 5200)], false),
  p("coriander", "Coriander", "دھنیا", "herbs", [u("gaddi", 1, 1, 40)]),
  p("lemon", "Lemon", "لیموں", "others", [u("kg", 0.5, 0.5, 400), u("piece", 1, 5, 12)]),
];
export const tierForClient = (type: "business" | "household"): Tier => (type === "household" ? "household" : "business");
export const sampleStops: Stop[] = [
  { id: "s1", client: "Sample Hotel", area: "F-7, Islamabad", items: [{ productId: "tomato", unit: "kg", qty: 20 }, { productId: "onion", unit: "kg", qty: 15 }], mapsQuery: "F-7 Markaz Islamabad", done: false },
  { id: "s2", client: "Sample Juice Shop", area: "Saddar, Rawalpindi", items: [{ productId: "banana", unit: "dozen", qty: 6 }, { productId: "lemon", unit: "kg", qty: 4 }], mapsQuery: "Saddar Rawalpindi", done: false },
];
