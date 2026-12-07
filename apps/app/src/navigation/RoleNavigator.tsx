import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Suspense, lazy, useMemo, type ComponentType } from "react";
import { ActivityIndicator, View } from "react-native";
import type { MessageKey, Role } from "@mandiyaar/shared";
import { useAuth } from "../auth";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";

// One app, one navigator per role, each loaded lazily so start-up stays fast (guide 1.1).
// Tab bar per role (Tab bar component): Client / Mandi / Driver. Admin stays on the web.
const navigators: Record<Exclude<Role, "admin">, ComponentType> = {
  client: lazy(() => import("./ClientTabs")),
  mandi: lazy(() => import("./MandiTabs")),
  driver: lazy(() => import("./DriverTabs")),
};

export default function RoleNavigator() {
  const { session } = useAuth();
  const { t } = useI18n();
  const { colors } = useTheme();
  const Nav = session && session.role !== "admin" ? navigators[session.role] : null;
  if (!Nav) return <Placeholder404 text={t("login.error.useApp" as MessageKey)} />;
  return (
    <Suspense fallback={<View style={{ flex: 1, justifyContent: "center", backgroundColor: colors.bg }}><ActivityIndicator color={colors.primary} /></View>}>
      <Nav />
    </Suspense>
  );
}
import Placeholder from "../screens/Placeholder";
const Placeholder404 = ({ text }: { text: string }) => <Placeholder code="!" title={text} />;

export const Tab = createBottomTabNavigator();
export function useTabOptions() {
  const { colors } = useTheme();
  return useMemo(() => ({
    headerShown: false,
    tabBarIcon: () => null, tabBarLabelStyle: { fontSize: 13, fontFamily: "Inter_600SemiBold", paddingBottom: 8 }, tabBarItemStyle: { justifyContent: "center" as const }, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.textMuted,
    tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, minHeight: 64 },
  }), [colors]);
}
