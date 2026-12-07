import { NetworkError, type QueueItem } from "./offlineQueue";
import { getCutoff, type CutoffInfo } from "./cutoff";
import { cartTotal, type BuyItem, type CartLine, type Khata, type KhataEntry, type Order, type Payment, type Product, type Purchase, type Pickup, type Stop, type Tier } from "./domain";
import { sampleProducts, sampleStops } from "./mockData";

/**
 * DEV-ONLY in-memory backend. Replace with the real API client; keep these method names/shapes as the contract.
 * `offline` lets you demo/test the offline queue; `serverNow()` is the single clock the UI must use (guide 7.1).
 */
export interface Profile { phone: string; name: string; area: string; type: "business" | "household"; tier: Tier; creditLimit: number; householdMinimum: number; hasOverdueBill: boolean; aiBotEnabled: boolean; prepaid: boolean }
export interface Bill { id: string; period: string; amount: number; status: "paid" | "due" | "overdue"; pdfUrl: string }
export interface StandingOrder { id: string; days: number[]; lines: CartLine[]; active: boolean }
export interface Notification { id: string; at: string; title: string; target: { kind: "order" | "payment" | "run"; id: string }; read: boolean }
const wait = (ms = 350) => new Promise((r) => setTimeout(r, ms));
const iso = (d = new Date()) => d.toISOString();

export class MockBackend {
  offline = false;
  failNext = false;
  private products = sampleProducts;
  private orders: Order[] = [{ id: "ORD-0042", placedAt: new Date(Date.now() - 2 * 864e5).toISOString(), deliveryDate: new Date(Date.now() - 864e5).toISOString(), status: "delivered", deliveredAt: new Date(Date.now() - 36e5).toISOString(), lines: [{ productId: "tomato", unit: "kg", qty: 20, priceAtAdd: 110, lockedPrice: 110 }], total: 2200 }]; // one past delivered order so Report a problem can be tried
  private payments: Payment[] = [{ id: "p1", amount: 5000, method: "easypaisa", status: "pending", at: iso() }];
  private entries: KhataEntry[] = [{ id: "k1", at: iso(), kind: "order", amount: 4200, ref: "ORD-0001" }];
  private notifications: Notification[] = [{ id: "n1", at: iso(), title: "Your payment is being checked", target: { kind: "payment", id: "p1" }, read: false }];
  private purchases: Purchase[] = [];
  private stops: Stop[] = structuredClone(sampleStops);
  private buy: BuyItem[] = [
    { productId: "tomato", unit: "kg", needed: 120, bought: 0, paid: 0 }, { productId: "onion", unit: "kg", needed: 90, bought: 0, paid: 0 },
    { productId: "banana", unit: "dozen", needed: 30, bought: 0, paid: 0 },
  ];
  private cashGiven = 50000;
  private nextOrder = 2;
  profiles: Record<string, Profile> = {
    "03000000001": { phone: "03000000001", name: "Sample Hotel", area: "F-7", type: "business", tier: "business", creditLimit: 20000, householdMinimum: 0, hasOverdueBill: false, aiBotEnabled: true, prepaid: false },
  };

  serverNow(): Date { return new Date(); }
  cutoff(): CutoffInfo { return getCutoff(this.serverNow()); }
  private async gate() { await wait(); if (this.offline) throw new NetworkError("offline"); if (this.failNext) { this.failNext = false; throw new Error("server error"); } }

  async getProfile(phone: string): Promise<Profile> { await this.gate(); return this.profiles[phone] ?? { ...this.profiles["03000000001"], phone, type: "household", tier: "household", householdMinimum: 500, creditLimit: 0, prepaid: true }; }
  async getProducts(): Promise<Product[]> { await this.gate(); return this.products; }
  async getOrders(): Promise<Order[]> { await this.gate(); return [...this.orders].reverse(); }
  async getOrder(id: string): Promise<Order | undefined> { await this.gate(); return this.orders.find((o) => o.id === id); }
  /** Price is LOCKED here, at placement time, from the current published price. */
  async placeOrder(lines: CartLine[], tier: Tier): Promise<Order> {
    await this.gate();
    const c = this.cutoff();
    const locked = lines.map((l) => { const p = this.products.find((x) => x.id === l.productId)!; const price = p.units.find((u) => u.code === l.unit)!.prices[tier]; return { ...l, priceAtAdd: price, lockedPrice: price }; });
    const o: Order = { id: `ORD-${String(this.nextOrder++).padStart(4, "0")}`, placedAt: iso(), deliveryDate: iso(c.deliveryDate), status: "placed", lines: locked, total: cartTotal(locked) };
    this.orders.push(o); this.entries.push({ id: `k${this.entries.length + 1}`, at: iso(), kind: "order", amount: o.total, ref: o.id });
    return o;
  }
  async cancelOrder(id: string) { await this.gate(); if (this.cutoff().state === "closed") throw new Error("past cutoff"); const o = this.orders.find((x) => x.id === id); if (o) o.status = "cancelled"; }
  async getKhata(): Promise<Khata> { await this.gate(); const bal = this.entries.reduce((s, e) => s + (e.kind === "order" ? e.amount : -e.amount), 0); return { balance: bal, creditLimit: 20000, dueAt: iso(new Date(Date.now() + 6 * 86_400_000)), entries: [...this.entries].reverse() }; }
  async getPayments(): Promise<Payment[]> { await this.gate(); return [...this.payments].reverse(); }
  async submitPayment(p: { amount: number; method: "easypaisa" | "bank"; screenshotUri: string }): Promise<Payment> {
    await this.gate(); const pay: Payment = { id: `p${this.payments.length + 1}`, amount: p.amount, method: p.method, status: "pending", at: iso() }; this.payments.push(pay); return pay;
  }
  async getNotifications(): Promise<Notification[]> { await this.gate(); return this.notifications; }

  private bills: Bill[] = [{ id: "b1", period: "2026-11", amount: 18400, status: "paid", pdfUrl: "#" }, { id: "b2", period: "2026-12", amount: 4200, status: "due", pdfUrl: "#" }];
  private standing: StandingOrder[] = [{ id: "so1", days: [1, 2, 3, 4, 5, 6], lines: [{ productId: "tomato", unit: "kg", qty: 10, priceAtAdd: 0 }], active: true }];
  async getBills(): Promise<Bill[]> { await this.gate(); return this.bills; }
  async getStandingOrders(): Promise<StandingOrder[]> { await this.gate(); return structuredClone(this.standing); }
  async saveStandingOrder(o: StandingOrder): Promise<void> { await this.gate(); const i = this.standing.findIndex((x) => x.id === o.id); if (i >= 0) this.standing[i] = o; else this.standing.push(o); }

  // Mandi person
  async getBuyList(): Promise<BuyItem[]> { await this.gate(); return structuredClone(this.buy); }
  async getPurchases(): Promise<Purchase[]> { await this.gate(); return structuredClone(this.purchases); }
  async getHistory(): Promise<{ date: string; items: number; total: number }[]> { await this.gate(); return [{ date: "2026-12-07", items: 12, total: 46200 }, { date: "2026-12-06", items: 10, total: 39800 }, { date: "2026-12-05", items: 11, total: 41350 }]; }
  async getCash(): Promise<{ given: number; spent: number }> { await this.gate(); return { given: this.cashGiven, spent: this.purchases.reduce((s, x) => s + x.paid, 0) }; }
  async recordPurchase(p: Purchase) { await this.gate(); this.purchases.push(p); const i = this.buy.find((b) => b.productId === p.productId && b.unit === p.unit); if (i) { i.bought += p.qty; i.paid += p.paid; } }
  // Driver
  async getPickups(): Promise<Pickup[]> { await this.gate(); return [{ id: "p1", name: "Rafiq", area: "I-11 Sabzi Mandi", items: [{ productId: "tomato", unit: "kg", qty: 120 }, { productId: "onion", unit: "kg", qty: 60 }] }]; }
  async getRun(): Promise<Stop[]> { await this.gate(); return structuredClone(this.stops); }
  async markDelivered(stopId: string, photoUri: string) { await this.gate(); void photoUri; const s = this.stops.find((x) => x.id === stopId); if (s) s.done = true; }

  /** Sender for the OfflineQueue: routes a queued action to the right call. */
  sendQueued = async (item: QueueItem) => {
    if (item.kind === "purchase") return this.recordPurchase(item.payload as Purchase);
    if (item.kind === "delivery") { const d = item.payload as { stopId: string; photoUri: string }; return this.markDelivered(d.stopId, d.photoUri); }
    throw new Error(`unknown action ${item.kind}`);
  };
}
export const backend = new MockBackend();
