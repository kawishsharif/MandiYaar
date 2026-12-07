import { useCallback, useEffect, useRef, useState } from "react";
import { NetworkError } from "@mandiyaar/shared";

/** loading / error / offline-with-cache in one place (S1-S3). Keeps last good data + "last updated" when a refresh fails. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<"offline" | "error" | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const alive = useRef(true);
  const load = useCallback(async () => {
    setLoading(true);
    try { const d = await fn(); if (!alive.current) return; setData(d); setUpdatedAt(new Date()); setError(null); }
    catch (e) { if (alive.current) setError(e instanceof NetworkError ? "offline" : "error"); }
    finally { if (alive.current) setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { alive.current = true; void load(); return () => { alive.current = false; }; }, [load]);
  return { data, loading, error, updatedAt, reload: load };
}
