import type { CutoffState } from "./cutoff";

export type Tier = "household" | "business" | "vip";
export type UnitCode = "kg" | "dozen" | "peti" | "gaddi" | "bori" | "piece";
export type Category = "sabzi" | "fruit" | "herbs" | "others";
/** Units, step and minimum come from the product record (set by admin), never hard-coded in UI. */
export interface Product {
  id: string; nameEn: string; nameUr: string; category: Category; inStock: boolean; photoUrl?: string;
  units: { code: UnitCode; step: number; min: number; prices: Record<Tier, number> }[];
}
export interface CartLine { productId: string; unit: UnitCode; qty: number; /** price at the time it was added */ priceAtAdd: number }

export const priceFor = (p: Product, unit: UnitCode, tier: Tier) => p.units.find((u) => u.code === unit)?.prices[tier] ?? 0;
export const lineTotal = (l: { qty: number; priceAtAdd: number }) => Math.round(l.qty * l.priceAtAdd);
export const cartTotal = (lines: CartLine[]) => lines.reduce((s, l) => s + lineTotal(l), 0);
/** Lines whose published price moved while they sat in the cart ("Price changed" card state). */
export const priceChanged = (lines: CartLine[], products: Product[], tier: Tier) =>
  lines.filter((l) => { const p = products.find((x) => x.id === l.productId); return p && priceFor(p, l.unit, tier) !== l.priceAtAdd; }).map((l) => l.productId);
export const clampQty = (qty: number, u: { step: number; min: number }) => Math.max(u.min, Math.round(qty / u.step) * u.step);

export type Blocker = "pastCutoff" | "overLimit" | "overdueBill" | "householdMin" | "empty";
export interface OrderContext { total: number; cutoff: CutoffState; tier: Tier; creditLimit: number; balance: number; hasOverdueBill: boolean; householdMinimum: number; prepaid?: boolean }
/** Rules from PRD 7.1/7.4. The backend enforces the same; the UI must show them clearly. */
export function orderBlockers(c: OrderContext, lines: number): Blocker[] {
  const b: Blocker[] = [];
  if (lines === 0) b.push("empty");
  if (c.tier !== "household" && c.balance + c.total > c.creditLimit) b.push("overLimit");
  if (c.tier !== "household" && c.hasOverdueBill) b.push("overdueBill");
  if (c.tier === "household" && c.total < c.householdMinimum) b.push("householdMin");
  return b;
}
/** Past cutoff is not a blocker: the order goes to the next delivery day (C9c). */
export const nearLimit = (balance: number, limit: number) => limit > 0 && balance / limit >= 0.8 && balance <= limit;
export const overLimit = (balance: number, limit: number) => limit > 0 && balance > limit;

export type OrderStatus = "placed" | "confirmed" | "outForDelivery" | "delivered" | "cancelled";
export interface Order { id: string; placedAt: string; deliveryDate: string; status: OrderStatus; deliveredAt?: string; lines: (CartLine & { lockedPrice: number })[]; total: number }
/** Edit/cancel only before cutoff (C12b-d). */
export const canEdit = (o: Order, cutoff: CutoffState) => cutoff !== "closed" && o.status === "placed";

export type PaymentStatus = "pending" | "verified" | "rejected";
export interface Payment { id: string; amount: number; method: "easypaisa" | "bank"; status: PaymentStatus; reason?: string; at: string }
export interface KhataEntry { id: string; at: string; kind: "order" | "payment" | "credit"; amount: number; ref: string }
export interface Khata { balance: number; creditLimit: number; dueAt?: string; entries: KhataEntry[] }

// ---- Mandi person ----
export interface BuyItem { productId: string; unit: UnitCode; needed: number; bought: number; paid: number; billPhotoUri?: string }
export interface Purchase { productId: string; unit: UnitCode; qty: number; paid: number; billPhotoUri?: string; at: string }
export const shortBy = (i: BuyItem) => Math.max(0, i.needed - i.bought);
/** Warn when the amount paid per unit is wildly off today's expected rate (M2b). */
export const priceLooksOff = (paid: number, qty: number, expectedPerUnit: number, tolerance = 0.5) =>
  qty > 0 && expectedPerUnit > 0 && Math.abs(paid / qty - expectedPerUnit) / expectedPerUnit > tolerance;

// ---- Driver ----
export interface Stop { id: string; client: string; area: string; items: { productId: string; unit: UnitCode; qty: number }[]; mapsQuery: string; done: boolean }
export interface Pickup { id: string; name: string; area: string; items: { productId: string; unit: UnitCode; qty: number }[] }
export const mapsUrl = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
