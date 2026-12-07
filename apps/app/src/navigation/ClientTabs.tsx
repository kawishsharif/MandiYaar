import Placeholder from "../screens/Placeholder";
import { useAuth } from "../auth";
import { useI18n } from "../i18n";
import { Tab, useTabOptions } from "./RoleNavigator";
import { Pressable, Text } from "react-native";

export default function ClientTabs() {
  const { t } = useI18n(); const opts = useTabOptions();
  return (
    <Tab.Navigator screenOptions={opts}>
      <Tab.Screen name="home" options={{ title: t("tab.home") }}>{() => <Placeholder code="C6" title={t("home.client")} />}</Tab.Screen>
      <Tab.Screen name="catalog" options={{ title: t("tab.catalog") }}>{() => <Placeholder code="C7" title={t("tab.catalog")} />}</Tab.Screen>
      <Tab.Screen name="cart" options={{ title: t("tab.cart") }}>{() => <Placeholder code="C9" title={t("tab.cart")} />}</Tab.Screen>
      <Tab.Screen name="khata" options={{ title: t("tab.khata") }}>{() => <Placeholder code="C16" title={t("tab.khata")} />}</Tab.Screen>
      <Tab.Screen name="profile" options={{ title: t("tab.profile") }} component={Profile} />
    </Tab.Navigator>
  );
}
export function Profile() {
  const { logout, session } = useAuth(); const { t } = useI18n();
  return (<><Placeholder code="C20" title={t("tab.profile")} />
    <Pressable accessibilityRole="button" onPress={logout} style={{ padding: 16, minHeight: 48 }}><Text>{t("home.logout")} · {session?.phone}</Text></Pressable></>);
}
