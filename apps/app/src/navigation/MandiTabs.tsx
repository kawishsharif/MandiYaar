import Placeholder from "../screens/Placeholder";
import { useAuth } from "../auth";
import { useI18n } from "../i18n";
import { Tab, useTabOptions } from "./RoleNavigator";
import { Pressable, Text } from "react-native";

import { Profile } from "./ClientTabs";
export default function MandiTabs() {
  const { t } = useI18n(); const opts = useTabOptions();
  return (
    <Tab.Navigator screenOptions={opts}>
      <Tab.Screen name="buy" options={{ title: t("tab.buy") }}>{() => <Placeholder code="M1" title={t("home.mandi")} />}</Tab.Screen>
      <Tab.Screen name="cash" options={{ title: t("tab.cash") }}>{() => <Placeholder code="M4" title={t("tab.cash")} />}</Tab.Screen>
      <Tab.Screen name="handover" options={{ title: t("tab.handover") }}>{() => <Placeholder code="M5" title={t("tab.handover")} />}</Tab.Screen>
      <Tab.Screen name="profile" options={{ title: t("tab.profile") }} component={Profile} />
    </Tab.Navigator>
  );
}
