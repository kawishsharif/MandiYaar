import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useI18n } from "../i18n";
import { Tab, tabIcon, useTabOptions } from "./RoleNavigator";
import type { DriverStack } from "./types";
import ProfileScreen from "../screens/Profile";
import { CompleteScreen, DriverHistoryScreen, IssueScreen, PhotoScreen, PickupScreen, RunScreen, StopScreen } from "../screens/Driver";

const Stack = createNativeStackNavigator<DriverStack>();
function Tabs() {
  const { t } = useI18n(); const opts = useTabOptions();
  return (
    <Tab.Navigator screenOptions={{ ...opts, tabBarStyle: { ...opts.tabBarStyle, minHeight: 72 } }}>
      <Tab.Screen name="run" component={RunScreen as never} options={{ title: t("tab.today"), tabBarIcon: tabIcon("cart") }} />
      <Tab.Screen name="history" component={DriverHistoryScreen} options={{ title: t("tab.history"), tabBarIcon: tabIcon("history") }} />
      <Tab.Screen name="profile" options={{ title: t("tab.profile"), tabBarIcon: tabIcon("person") }}>{() => <ProfileScreen size="L" />}</Tab.Screen>
    </Tab.Navigator>
  );
}
// D1-D8: one stack so Back always returns to the previous step of the run.
export default function DriverTabs() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={Tabs} />
      <Stack.Screen name="Pickup" component={PickupScreen} />
      <Stack.Screen name="Stop" component={StopScreen} />
      <Stack.Screen name="Photo" component={PhotoScreen} />
      <Stack.Screen name="Issue" component={IssueScreen} />
      <Stack.Screen name="Complete" component={CompleteScreen} />
    </Stack.Navigator>
  );
}
