import { createContext, useContext, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import { dark, light, type ThemeColors } from "@mandiyaar/shared";

// Follows the phone setting; a manual switch in Profile (C20) can be layered on later.
const Ctx = createContext<{ colors: ThemeColors; isDark: boolean }>({ colors: light, isDark: false });
export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const isDark = useColorScheme() === "dark";
  return <Ctx.Provider value={{ colors: isDark ? dark : light, isDark }}>{children}</Ctx.Provider>;
};
export const useTheme = () => useContext(Ctx);
