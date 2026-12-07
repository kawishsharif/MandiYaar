/**
 * Offline-first action queue (guide 7.5). Every action is saved locally FIRST, then synced in order.
 * An entry is only removed after the server accepted it, so nothing is ever lost.
 * Storage is injected: expo-sqlite in the app, anything with get/set in tests.
 */
export interface QueueStore { load(): Promise<QueueItem[]>; save(items: QueueItem[]): Promise<void> }
export interface QueueItem { id: string; kind: string; payload: unknown; createdAt: number; attempts: number; lastError?: string; /** local file URIs queued with the record */ files?: string[] }
export type SyncState = "synced" | "offline" | "syncing" | "failed";
export type Sender = (item: QueueItem) => Promise<void>; // throws on failure; throw NetworkError when offline
export class NetworkError extends Error {}

export class OfflineQueue {
  private items: QueueItem[] = [];
  private loaded = false;
  private running: Promise<void> | null = null;
  state: SyncState = "synced";
  private listeners = new Set<() => void>();
  constructor(private store: QueueStore, private send: Sender, private now = () => Date.now()) {}

  subscribe(fn: () => void): () => void { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  private emit() { this.listeners.forEach((f) => f()); }
  private async ensure() { if (!this.loaded) { this.items = await this.store.load(); this.loaded = true; } }
  async pending() { await this.ensure(); return [...this.items]; }

  async enqueue(kind: string, payload: unknown, files?: string[]) {
    await this.ensure();
    const item: QueueItem = { id: `${this.now()}-${Math.random().toString(36).slice(2, 8)}`, kind, payload, createdAt: this.now(), attempts: 0, files };
    this.items.push(item);
    await this.store.save(this.items); // local first
    this.emit();
    return item;
  }

  /** Sync in order. Stops at the first failure so order is preserved; failed items stay for Retry (M14/D16). */
  flush(): Promise<void> {
    if (this.running) return this.running;
    this.running = (async () => {
      await this.ensure();
      if (!this.items.length) { this.state = "synced"; this.emit(); return; }
      this.state = "syncing"; this.emit();
      while (this.items.length) {
        const head = this.items[0];
        try { await this.send(head); }
        catch (e) {
          head.attempts++; head.lastError = e instanceof Error ? e.message : String(e);
          await this.store.save(this.items);
          this.state = e instanceof NetworkError ? "offline" : "failed"; this.emit(); return;
        }
        this.items.shift();
        await this.store.save(this.items);
      }
      this.state = "synced"; this.emit();
    })().finally(() => { this.running = null; });
    return this.running;
  }
  /** Items that failed for a non-network reason, for the sync-failed screen. */
  async failed() { await this.ensure(); return this.items.filter((i) => i.lastError && this.state === "failed"); }
}
