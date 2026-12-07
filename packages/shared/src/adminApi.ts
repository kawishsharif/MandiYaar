import { NetworkError } from "./offlineQueue";
/**
 * DEV-ONLY admin backend + role model (guide 7.7). The UI hides what a role can't use; the REAL backend must still check.
 * Roles: Super admin, Accounts, Dispatcher, Support.
 */
export type StaffRole = "super" | "accounts" | "dispatcher" | "support";
export type Row = { id: string } & Record<string, string | number | boolean>;
export interface MenuItem { id: string; code: string; label: string; roles: StaffRole[] }
const ALL: StaffRole[] = ["super", "accounts", "dispatcher", "support"];
export const adminMenu: MenuItem[] = [
  { id: "dashboard", code: "A2", label: "Dashboard", roles: ALL },
  { id: "products", code: "A3", label: "Products", roles: ["super"] },
  { id: "pricing", code: "A4/A5", label: "Daily pricing", roles: ["super", "accounts"] },
  { id: "clients", code: "A6/A7", label: "Clients", roles: ["super", "accounts", "support"] },
  { id: "orders", code: "A8", label: "Orders", roles: ["super", "dispatcher", "support"] },
  { id: "buying-plan", code: "A9", label: "Buying plan", roles: ["super", "dispatcher"] },
  { id: "mandi-cash", code: "A10", label: "Mandi cash", roles: ["super", "accounts"] },
  { id: "dispatch", code: "A11/A12", label: "Dispatch and live map", roles: ["super", "dispatcher"] },
  { id: "payments", code: "A13", label: "Payments", roles: ["super", "accounts"] },
  { id: "complaints", code: "A14", label: "Complaints", roles: ["super", "support"] },
  { id: "stock", code: "A15", label: "Stock and wastage", roles: ["super", "dispatcher"] },
  { id: "approvals", code: "A16", label: "Users and approvals", roles: ["super", "support"] },
  { id: "staff", code: "A17", label: "Staff and roles", roles: ["super"] },
  { id: "ai-settings", code: "A18", label: "AI bot settings", roles: ["super"] },
  { id: "ai-logs", code: "A19", label: "AI logs", roles: ["super", "support"] },
  { id: "reports", code: "A20-A23", label: "Reports", roles: ["super", "accounts"] },
  { id: "payment-accounts", code: "A24", label: "Payment accounts", roles: ["super", "accounts"] },
  { id: "settings", code: "A25", label: "Settings", roles: ["super"] },
];
export const menuFor = (r: StaffRole) => adminMenu.filter((m) => m.roles.includes(r));
export const canAccess = (r: StaffRole, id: string) => menuFor(r).some((m) => m.id === id);

export interface StaffSession { token: string; name: string; role: StaffRole }
const staff: Record<string, { name: string; role: StaffRole }> = { "03000000010": { name: "Sample Super Admin", role: "super" }, "03000000011": { name: "Sample Accounts", role: "accounts" }, "03000000012": { name: "Sample Dispatcher", role: "dispatcher" }, "03000000013": { name: "Sample Support", role: "support" } };
const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms));
const mk = (n: number, f: (i: number) => Omit<Row, "id">, p: string): Row[] => Array.from({ length: n }, (_, i) => ({ id: `${p}${i + 1}`, ...f(i) }) as Row);

export class MockAdmin {
  offline = false; failNext = false; private audit: string[] = [];
  private settings: Record<string, string | number> = { cutoffHour: 23, timezone: "Asia/Karachi", supportPhone: "", householdMinimum: 500 };
  private ai = { provider: "provider", model: "model", keySet: false };
  private t: Record<string, Row[]> = {
    products: mk(8, (i) => ({ name: ["Tomato", "Onion", "Potato", "Okra", "Banana", "Apple", "Coriander", "Lemon"][i], category: ["sabzi", "sabzi", "sabzi", "sabzi", "fruit", "fruit", "herbs", "others"][i], units: ["kg, peti", "kg, bori", "kg, bori", "kg", "dozen", "kg, peti", "gaddi", "kg, piece"][i], inStock: i !== 5 }), "pr"),
    pricing: mk(8, (i) => ({ product: ["Tomato", "Onion", "Potato", "Okra", "Banana", "Apple", "Coriander", "Lemon"][i], household: [120, 90, 80, 260, 220, 320, 40, 400][i], business: [110, 83, 74, 239, 202, 294, 37, 368][i], vip: [103, 77, 69, 224, 189, 275, 34, 344][i], published: false }), "pc"),
    clients: mk(25, (i) => ({ name: `Sample Client ${i + 1}`, type: i % 4 === 0 ? "household" : "business", area: ["F-7", "G-9", "Saddar", "I-8"][i % 4], balance: (i * 1370) % 9000, limit: i % 4 === 0 ? 0 : 20000, blocked: false }), "cl"),
    orders: mk(30, (i) => ({ ref: `ORD-${String(i + 1).padStart(4, "0")}`, client: `Sample Client ${(i % 25) + 1}`, total: 900 + ((i * 731) % 8000), status: ["placed", "confirmed", "outForDelivery", "delivered"][i % 4], source: ["App", "Web", "Bot", "Standing"][i % 4], delivery: `${8 - (i % 4 === 3 ? 1 : 0)} Dec` }), "or"),
    "buying-plan": mk(8, (i) => ({ item: ["Tomato", "Onion", "Potato", "Okra", "Banana", "Apple", "Coriander", "Lemon"][i], needed: [120, 90, 70, 25, 30, 12, 60, 18][i], unit: ["kg", "kg", "kg", "kg", "dozen", "kg", "gaddi", "kg"][i], assigned: i < 4 ? "Rafiq" : "Akram", bought: [120, 50, 70, 0, 30, 12, 0, 18][i], amount: [9600, 4500, 5600, 0, 6000, 3500, 0, 6400][i], status: ["bought", "short", "bought", "pending", "bought", "bought", "pending", "bought"][i] }), "bp"),
    "mandi-cash": mk(3, (i) => ({ person: `Mandi person ${i + 1}`, given: 50000, spent: [41000, 12000, 0][i], dayClosed: false }), "mc"),
    dispatch: mk(4, (i) => ({ driver: `Driver ${i + 1}`, vehicle: i % 2 ? "Own Suzuki Ravi" : "Company Suzuki Ravi", stops: 6 + i, done: i * 2, lat: 33.68 + i * 0.01, lng: 73.04 + i * 0.01 }), "dr"),
    payments: mk(12, (i) => ({ client: `Sample Client ${i + 1}`, amount: 2000 + i * 500, method: i % 2 ? "bank" : "easypaisa", status: i < 8 ? "pending" : i === 8 ? "verified" : "rejected" }), "pm"),
    complaints: mk(6, (i) => ({ client: `Sample Client ${i + 1}`, order: `ORD-${String(i + 3).padStart(4, "0")}`, note: "Items short (sample)", amount: 300 + i * 100, status: i < 4 ? "open" : "approved" }), "cp"),
    stock: mk(8, (i) => ({ item: ["Tomato", "Onion", "Potato", "Okra", "Banana", "Apple", "Coriander", "Lemon"][i], bought: 100 + i * 5, delivered: 95 + i * 5 - (i % 3) * 3, wastage: (i % 3) * 3 }), "st"),
    approvals: mk(7, (i) => ({ name: `Sample Applicant ${i + 1}`, phone: `0300000${String(100 + i)}`, cnic: "00000-0000000-0", vehicle: i % 4 === 2 ? `${i % 2 ? "Own" : "Company"} · RIA ${5521 - i * 100}` : "—", role: ["business", "household", "driver", "mandi"][i % 4], status: "pending" }), "ap"),
    staff: mk(4, (i) => ({ name: Object.values(staff)[i].name, role: Object.values(staff)[i].role, active: true }), "sf"),
    "ai-logs": mk(10, (i) => ({ user: `Sample Client ${i + 1}`, input: "voice note (sample)", result: i % 4 === 3 ? "not understood" : "draft created", confirmed: i % 4 !== 3 && i % 2 === 0 }), "ai"),
    "payment-accounts": mk(2, (i) => ({ type: i ? "bank" : "easypaisa", title: "Account title (to be supplied)", number: "to be supplied", shown: true }), "pa"),
    reports: mk(4, (i) => ({ report: ["A20 Daily profit", "A21 Outstanding khata", "A22 Cash and wastage", "A23 Driver deliveries"][i], period: "today", value: "to be computed by backend" }), "rp"),
  };
  private async gate() { await wait(); if (this.offline) throw new NetworkError("offline"); if (this.failNext) { this.failNext = false; throw new Error("server error"); } }

  async login(phone: string, pin: string): Promise<StaffSession | "wrong" | "locked"> { await this.gate(); const s = staff[phone]; if (!s || pin !== "1234") return "wrong"; return { token: `staff.${s.role}.${phone}`, name: s.name, role: s.role }; }
  async me(token: string): Promise<StaffSession | null> { const [, role, phone] = token.split("."); const s = staff[phone]; return s && s.role === role ? { token, name: s.name, role: s.role } : null; }
  async list(table: string): Promise<Row[]> { await this.gate(); return structuredClone(this.t[table] ?? []); }
  async stats() { await this.gate(); return { kgToBuy: this.t["buying-plan"].reduce((a, r) => a + (r.unit === "kg" ? Number(r.needed) : 0), 0), revenue: this.t.orders.reduce((a, r) => a + Number(r.total), 0), cashGiven: this.t["mandi-cash"].reduce((a, r) => a + Number(r.given), 0), cashSpent: this.t["mandi-cash"].reduce((a, r) => a + Number(r.spent), 0), overdueKhata: this.t.clients.reduce((a, r) => a + (Number(r.limit) > 0 && Number(r.balance) > Number(r.limit) * 0.8 ? Number(r.balance) : 0), 0), overLimit: this.t.clients.filter((r) => Number(r.limit) > 0 && Number(r.balance) > Number(r.limit) * 0.8).map((r) => String(r.name)), ordersToday: this.t.orders.length, pendingPayments: this.t.payments.filter((p) => p.status === "pending").length, pendingApprovals: this.t.approvals.filter((p) => p.status === "pending").length, openComplaints: this.t.complaints.filter((p) => p.status === "open").length }; }
  /** One entry point for row actions: P1 publish prices, P2 reject payment, P3 reject signup, P4 close day, P5 block client, P6 reset PIN, P7 verify payment. */
  async act(table: string, ids: string[], action: string, reason?: string) {
    await this.gate(); const rows = this.t[table].filter((r) => ids.includes(r.id));
    for (const r of rows) {
      if (table === "pricing" && action === "publish") r.published = true;
      if (table === "payments") r.status = action === "verify" ? "verified" : "rejected";
      if (table === "approvals") r.status = action === "approve" ? "approved" : "rejected";
      if (table === "buying-plan" && action.startsWith("assign:")) r.assigned = action.slice(7);
      if (table === "clients" && action === "block") r.blocked = true;
      if (table === "clients" && action === "unblock") r.blocked = false;
      if (table === "orders" && action === "cancel") r.status = "cancelled";
      if (table === "orders" && action === "closeDay") { if (r.status === "placed") r.status = "confirmed"; }
      if (table === "mandi-cash" && action === "close") r.dayClosed = true;
      if (table === "complaints") r.status = action === "approve" ? "approved" : "rejected";
      this.audit.push(`${action} ${table} ${r.id}${reason ? ` (${reason})` : ""}`);
    }
  }
  async getSettings() { await this.gate(); return { ...this.settings }; }
  async saveSettings(s: Record<string, string | number>) { await this.gate(); this.settings = { ...this.settings, ...s }; }
  async getAi() { await this.gate(); return { ...this.ai }; }
  /** The API key is write-only: it is sent to the backend and never read back to the browser. */
  async saveAi(p: { provider: string; model: string; apiKey?: string }) { await this.gate(); this.ai = { provider: p.provider, model: p.model, keySet: p.apiKey ? true : this.ai.keySet }; }
}
export const admin = new MockAdmin();
