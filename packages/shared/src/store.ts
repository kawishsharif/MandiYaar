/** Tiny framework-agnostic store; wrap with React's useSyncExternalStore in app and web. */
export interface Store<T> { get(): T; set(p: Partial<T> | ((s: T) => Partial<T>)): void; subscribe(fn: () => void): () => void }
export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial; const subs = new Set<() => void>();
  return { get: () => state, subscribe: (fn) => { subs.add(fn); return () => { subs.delete(fn); }; },
    set: (p) => { state = { ...state, ...(typeof p === "function" ? p(state) : p) }; subs.forEach((f) => f()); } };
}
