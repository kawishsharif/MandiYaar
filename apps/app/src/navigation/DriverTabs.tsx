import Placeholder from "../screens/Placeholder";
import { useAuth } from "../auth";
import { useI18n } from "../i18n";
import { Tab, useTabOptions } from "./RoleNavigator";
import { Pressable, Text } from "react-native";

import { Profile } from "./ClientTabs";
export default function DriverTabs() {
  const { t } = useI18n(); const opts = useTabOptions();
  return (
    <Tab.Navigator screenOptions={opts}>
      <Tab.Screen name="run" options={{ title: t("tab.run") }}>{() => <Placeholder code="D1" title={t("home.driver")} />}</Tab.Screen>
      <Tab.Screen name="stops" options={{ title: t("tab.stops") }}>{() => <Placeholder code="D4" title={t("tab.stops")} />}</Tab.Screen>
      <Tab.Screen name="profile" options={{ title: t("tab.profile") }} component={Profile} />
    </Tab.Navigator>
  );
}
