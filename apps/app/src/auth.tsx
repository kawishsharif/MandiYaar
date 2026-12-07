import * as SecureStore from "expo-secure-store";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { mockAuth, type AuthApi, type LoginResult, type Session } from "@mandiyaar/shared";

const api: AuthApi = mockAuth; // swap for the real API client
const KEY = "session";
type State = { session: Session | null; ready: boolean; login: (phone: string, pin: string) => Promise<LoginResult>; logout: () => Promise<void> };
const Ctx = createContext<State>(null as never);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  // On start, never trust a stored role: re-check token + role with the server (guide 1.1).
  useEffect(() => {
    (async () => {
      try {
        const raw = await SecureStore.getItemAsync(KEY);
        const stored = raw ? (JSON.parse(raw) as Session) : null;
        setSession(stored ? await api.me(stored.token) : null);
      } catch { setSession(null); } finally { setReady(true); }
    })();
  }, []);
  const login = useCallback(async (phone: string, pin: string) => {
    const r = await api.login(phone, pin);
    if (r.ok) { await SecureStore.setItemAsync(KEY, JSON.stringify(r.session)).catch(() => {}); setSession(r.session); }
    return r;
  }, []);
  // TODO(offline): warn and keep data if the offline queue has unsynced entries before clearing (guide 1.1).
  const logout = useCallback(async () => { await SecureStore.deleteItemAsync(KEY).catch(() => {}); setSession(null); }, []);
  return <Ctx.Provider value={{ session, ready, login, logout }}>{children}</Ctx.Provider>;
};
export const useAuth = () => useContext(Ctx);
