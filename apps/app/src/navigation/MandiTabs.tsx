import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useI18n } from "../i18n";
import { Tab, tabIcon, useTabOptions } from "./RoleNavigator";
import type { MandiStack } from "./types";
import ProfileScreen from "../screens/Profile";
import { BuyItemScreen, BuyListScreen, CashScreen, HandoverScreen, HistoryScreen, ShortScreen } from "../screens/Mandi";

const Stack = createNativeStackNavigator<MandiStack>();
function Tabs() {
  const { t } = useI18n(); const opts = useTabOptions();
  return (
    <Tab.Navigator screenOptions={{ ...opts, tabBarStyle: { ...opts.tabBarStyle, minHeight: 72 } }}>
      <Tab.Screen name="buy" component={BuyListScreen as never} options={{ title: t("tab.buylist"), tabBarIcon: tabIcon("cart") }} />
      <Tab.Screen name="cash" component={CashScreen as never} options={{ title: t("tab.cash"), tabBarIcon: tabIcon("cash") }} />
      <Tab.Screen name="history" component={HistoryScreen} options={{ title: t("tab.history"), tabBarIcon: tabIcon("history") }} />
    </Tab.Navigator>
  );
}
// M1-M6 + settings (M10, reached from the gear). One stack so Back always returns to the list.
export default function MandiTabs() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={Tabs} />
      <Stack.Screen name="Buy" component={BuyItemScreen} />
      <Stack.Screen name="Short" component={ShortScreen} />
      <Stack.Screen name="Handover" component={HandoverScreen} />
      <Stack.Screen name="Settings">{({ navigation }) => <ProfileScreen size="L" onBack={navigation.goBack} />}</Stack.Screen>
    </Stack.Navigator>
  );
}
