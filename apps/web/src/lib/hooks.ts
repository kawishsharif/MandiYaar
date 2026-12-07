"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { backend, createStore, mockAuth, NetworkError, type CartLine, type Profile, type Session } from "@mandiyaar/shared";

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T>(); const [loading, setLoading] = useState(true); const [error, setError] = useState<"offline" | "error" | null>(null);
  const alive = useRef(true);
  const load = useCallback(async () => {
    setLoading(true);
    try { const d = await fn(); if (alive.current) { setData(d); setError(null); } } catch (e) { if (alive.current) setError(e instanceof NetworkError ? "offline" : "error"); } finally { if (alive.current) setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { alive.current = true; void load(); return () => { alive.current = false; }; }, [load]);
  return { data, loading, error, reload: load };
}

/** Session re-checked with the server on every load; role never trusted from storage alone. */
export function useSession() {
  const [s, setS] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    let tok: string | null = null; try { const raw = localStorage.getItem("session"); tok = raw ? (JSON.parse(raw) as Session).token : null; } catch {}
    if (!tok) return setS(null);
    mockAuth.me(tok).then(setS);
  }, []);
  return s;
}
export function useProfile(phone?: string) { return useAsync<Profile>(() => backend.getProfile(phone!), [phone]); }

export const cartStore = createStore<{ lines: CartLine[] }>({ lines: [] });
export function useCart() { const [l, setL] = useState(cartStore.get().lines); useEffect(() => cartStore.subscribe(() => setL(cartStore.get().lines)), []); return l; }
export const cart = {
  set: (line: CartLine) => cartStore.set(({ lines }) => ({ lines: [...lines.filter((l) => !(l.productId === line.productId && l.unit === line.unit)), line] })),
  remove: (id: string, unit: string) => cartStore.set(({ lines }) => ({ lines: lines.filter((l) => !(l.productId === id && l.unit === unit)) })),
  clear: () => cartStore.set({ lines: [] }),
};
/** Server clock: offset from the mock server, never the phone clock. */
export function useServerNow(ms = 15_000) { const [n, setN] = useState(() => backend.serverNow()); useEffect(() => { const id = setInterval(() => setN(backend.serverNow()), ms); return () => clearInterval(id); }, [ms]); return n; }
