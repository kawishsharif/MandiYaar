import * as SecureStore from "expo-secure-store";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import { dark, light, type ThemeColors } from "@mandiyaar/shared";

// Follows the phone setting by default; Profile (C20) can force light or dark.
export type Mode = "auto" | "light" | "dark";
const Ctx = createContext<{ colors: ThemeColors; isDark: boolean; mode: Mode; setMode: (m: Mode) => void }>({ colors: light, isDark: false, mode: "auto", setMode: () => {} });
export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const system = useColorScheme(); const [mode, setModeState] = useState<Mode>("auto");
  useEffect(() => { SecureStore.getItemAsync("theme").then((v) => v && setModeState(v as Mode)).catch(() => {}); }, []);
  const isDark = mode === "auto" ? system === "dark" : mode === "dark";
  const setMode = (m: Mode) => { setModeState(m); SecureStore.setItemAsync("theme", m).catch(() => {}); };
  return <Ctx.Provider value={{ colors: isDark ? dark : light, isDark, mode, setMode }}>{children}</Ctx.Provider>;
};
export const useTheme = () => useContext(Ctx);
