import * as SecureStore from "expo-secure-store";
import * as Updates from "expo-updates";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { I18nManager, Platform } from "react-native";
import { isRtl, makeT, type Locale, type TFn } from "@mandiyaar/shared";

const KEY = "language";
const Ctx = createContext<{ locale: Locale; t: TFn; setLocale: (l: Locale) => Promise<void>; chosen: boolean | undefined }>(null as never);

export const I18nProvider = ({ children }: { children: ReactNode }) => {
  const [locale, setLoc] = useState<Locale>(I18nManager.isRTL ? "ur" : "en");
  const [chosen, setChosen] = useState<boolean | undefined>(undefined); // C1 shows on first launch only
  useEffect(() => { SecureStore.getItemAsync(KEY).then((v) => { if (v) setLoc((cur) => (v as Locale) ?? cur); setChosen((c) => c === true || !!v); }).catch(() => setChosen((c) => c === true)); }, []);
  // Direction changes need a reload (guide 8): save, flip RTL, restart.
  const setLocale = useCallback(async (l: Locale) => {
    setLoc(l); setChosen(true); // update the UI first; persisting is best-effort
    try { await Promise.race([SecureStore.setItemAsync(KEY, l), new Promise((r) => setTimeout(r, 1500))]); } catch {}
    if (Platform.OS === "web") { if (typeof document !== "undefined") document.documentElement.dir = isRtl(l) ? "rtl" : "ltr"; return; } // web preview: no reload needed
    if (I18nManager.isRTL !== isRtl(l)) {
      I18nManager.allowRTL(true); I18nManager.forceRTL(isRtl(l));
      await Updates.reloadAsync().catch(() => {});
    }
  }, []);
  const value = useMemo(() => ({ locale, t: makeT(locale), setLocale, chosen }), [locale, setLocale, chosen]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};
export const useI18n = () => useContext(Ctx);
