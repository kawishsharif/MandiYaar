import * as SecureStore from "expo-secure-store";
import * as Updates from "expo-updates";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { I18nManager } from "react-native";
import { isRtl, makeT, type Locale, type TFn } from "@mandiyaar/shared";

const KEY = "language";
const Ctx = createContext<{ locale: Locale; t: TFn; setLocale: (l: Locale) => Promise<void> }>(null as never);

export const I18nProvider = ({ children }: { children: ReactNode }) => {
  const [locale, setLoc] = useState<Locale>(I18nManager.isRTL ? "ur" : "en");
  useEffect(() => { SecureStore.getItemAsync(KEY).then((v) => v && setLoc(v as Locale)).catch(() => {}); }, []);
  // Direction changes need a reload (guide 8): save, flip RTL, restart.
  const setLocale = useCallback(async (l: Locale) => {
    await SecureStore.setItemAsync(KEY, l).catch(() => {});
    setLoc(l);
    if (I18nManager.isRTL !== isRtl(l)) {
      I18nManager.allowRTL(true); I18nManager.forceRTL(isRtl(l));
      await Updates.reloadAsync().catch(() => {});
    }
  }, []);
  const value = useMemo(() => ({ locale, t: makeT(locale), setLocale }), [locale, setLocale]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};
export const useI18n = () => useContext(Ctx);
