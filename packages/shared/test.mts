import assert from "node:assert/strict";
import { OfflineQueue, NetworkError, type QueueItem } from "./src/offlineQueue.ts";
import { getCutoff } from "./src/cutoff.ts";
import { orderBlockers, priceChanged, clampQty, cartTotal, priceLooksOff } from "./src/domain.ts";
import { sampleProducts } from "./src/mockData.ts";

// cutoff on server time (Asia/Karachi = UTC+5): 22:30 PKT = 17:30Z -> closing soon; 23:30 PKT -> closed, delivery +2 days
assert.equal(getCutoff(new Date("2026-12-07T17:30:00Z")).state, "closing-soon");
assert.equal(getCutoff(new Date("2026-12-07T10:00:00Z")).state, "countdown");
assert.equal(getCutoff(new Date("2026-12-07T18:30:00Z")).state, "closed");
assert.equal(getCutoff(new Date("2026-12-07T10:00:00Z")).deliveryDate.toISOString().slice(0, 10), "2026-12-08");
assert.equal(getCutoff(new Date("2026-12-07T18:30:00Z")).deliveryDate.toISOString().slice(0, 10), "2026-12-09");

// order rules
const ctx = { total: 1000, cutoff: "countdown" as const, tier: "business" as const, creditLimit: 5000, balance: 4500, hasOverdueBill: false, householdMinimum: 500 };
assert.deepEqual(orderBlockers(ctx, 1), ["overLimit"]);
assert.deepEqual(orderBlockers({ ...ctx, balance: 0, hasOverdueBill: true }, 1), ["overdueBill"]);
assert.deepEqual(orderBlockers({ ...ctx, tier: "household", total: 300 }, 1), ["householdMin"]);
assert.deepEqual(orderBlockers(ctx, 0).includes("empty"), true);

// price lock / change, qty step
const tomato = sampleProducts[0];
assert.deepEqual(priceChanged([{ productId: "tomato", unit: "kg", qty: 1, priceAtAdd: 100 }], sampleProducts, "household"), ["tomato"]);
assert.equal(clampQty(0.2, { step: 0.5, min: 0.5 }), 0.5);
assert.equal(cartTotal([{ productId: "tomato", unit: "kg", qty: 2.5, priceAtAdd: 120 }]), 300);
assert.equal(priceLooksOff(1200, 10, 120), false); assert.equal(priceLooksOff(2000, 10, 120), true);
void tomato;

// offline queue: local first, in order, never lost, resumes after failure
let online = false; const sent: string[] = []; let disk: QueueItem[] = [];
const q = new OfflineQueue({ load: async () => structuredClone(disk), save: async (i) => { disk = structuredClone(i); } },
  async (it) => { if (!online) throw new NetworkError("offline"); sent.push(it.kind); });
await q.enqueue("a", 1); await q.enqueue("b", 2); await q.enqueue("c", 3, ["file://photo.jpg"]);
assert.equal(disk.length, 3, "saved locally before any sync");
await q.flush(); assert.equal(q.state, "offline"); assert.equal(disk.length, 3, "nothing lost while offline"); assert.equal(sent.length, 0);
online = true; await q.flush(); assert.equal(q.state, "synced"); assert.deepEqual(sent, ["a", "b", "c"], "synced in order"); assert.equal(disk.length, 0);
// non-network failure keeps item + stops (order preserved), retry succeeds
let fail = true; const sent2: string[] = []; disk = [];
const q2 = new OfflineQueue({ load: async () => structuredClone(disk), save: async (i) => { disk = structuredClone(i); } },
  async (it) => { if (fail && it.kind === "x") throw new Error("server 500"); sent2.push(it.kind); });
await q2.enqueue("x", 1); await q2.enqueue("y", 2);
await q2.flush(); assert.equal(q2.state, "failed"); assert.equal(disk.length, 2); assert.equal(disk[0].lastError, "server 500");
fail = false; await q2.flush(); assert.deepEqual(sent2, ["x", "y"]);
console.log("all shared tests passed");
