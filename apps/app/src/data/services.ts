import NetInfo from "@react-native-community/netinfo";
import * as SQLite from "expo-sqlite";
import { useEffect, useState } from "react";
import { backend, createStore, OfflineQueue, type CartLine, type QueueItem, type QueueStore, type SyncState } from "@mandiyaar/shared";

// ---- Offline queue persisted in SQLite (NOT AsyncStorage; guide 7.5). Saved locally FIRST, synced in order. ----
let dbp: Promise<SQLite.SQLiteDatabase> | null = null;
const db = () => (dbp ??= SQLite.openDatabaseAsync("mandiyaar.db").then(async (d) => { await d.execAsync("CREATE TABLE IF NOT EXISTS queue (seq INTEGER PRIMARY KEY AUTOINCREMENT, json TEXT NOT NULL)"); return d; }));
const sqliteStore: QueueStore = {
  async load() { const d = await db(); return (await d.getAllAsync<{ json: string }>("SELECT json FROM queue ORDER BY seq")).map((r) => JSON.parse(r.json) as QueueItem); },
  async save(items) { const d = await db(); await d.withTransactionAsync(async () => { await d.runAsync("DELETE FROM queue"); for (const i of items) await d.runAsync("INSERT INTO queue (json) VALUES (?)", JSON.stringify(i)); }); },
};
export const queue = new OfflineQueue(sqliteStore, backend.sendQueued);
// Sync when signal returns, and retry now and then while the app is open.
NetInfo.addEventListener((s) => { if (s.isConnected) void queue.flush(); });
setInterval(() => void queue.flush(), 30_000);

export function useQueue() {
  const [snap, setSnap] = useState<{ state: SyncState; pending: number }>({ state: queue.state, pending: 0 });
  useEffect(() => {
    const read = async () => setSnap({ state: queue.state, pending: (await queue.pending()).length });
    void read(); void queue.flush();
    return queue.subscribe(() => void read());
  }, []);
  return snap;
}

// ---- Cart ----
export const cartStore = createStore<{ lines: CartLine[] }>({ lines: [] });
export function useCart() {
  const [s, setS] = useState(cartStore.get());
  useEffect(() => cartStore.subscribe(() => setS(cartStore.get())), []);
  return s.lines;
}
export const cart = {
  set(line: CartLine) { cartStore.set(({ lines }) => ({ lines: [...lines.filter((l) => !(l.productId === line.productId && l.unit === line.unit)), line] })); },
  remove(productId: string, unit: string) { cartStore.set(({ lines }) => ({ lines: lines.filter((l) => !(l.productId === productId && l.unit === unit)) })); },
  clear() { cartStore.set({ lines: [] }); },
};

// ---- Server clock (never the phone clock) ----
export function useServerNow(everyMs = 30_000) {
  const [now, setNow] = useState(() => backend.serverNow());
  useEffect(() => { const id = setInterval(() => setNow(backend.serverNow()), everyMs); return () => clearInterval(id); }, [everyMs]);
  return now;
}

// ---- Profile (tier, credit limit, flags) cached per phone ----
import { backend as _b, type Profile } from "@mandiyaar/shared";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../auth";
export function useProfile() {
  const { session } = useAuth();
  const r = useAsync<Profile>(() => _b.getProfile(session!.phone), [session?.phone]);
  return { profile: r.data, ...r };
}
