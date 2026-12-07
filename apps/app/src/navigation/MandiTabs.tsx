import { useState } from "react";
import type { BuyItem } from "@mandiyaar/shared";
import { useI18n } from "../i18n";
import { Tab, useTabOptions } from "./RoleNavigator";
import ProfileScreen from "../screens/Profile";
import { BuyItemScreen, BuyListScreen, CashScreen, HandoverScreen } from "../screens/Mandi";

function BuyTab() { // M1 -> M2 (one screen code per route; M2b/M3 are states inside)
  const [item, setItem] = useState<BuyItem | null>(null);
  return item ? <BuyItemScreen key={item.productId + item.unit} item={item} onDone={() => setItem(null)} /> : <BuyListScreen onOpen={setItem} />;
}
export default function MandiTabs() {
  const { t } = useI18n(); const opts = useTabOptions();
  return (
    <Tab.Navigator screenOptions={{ ...opts, tabBarStyle: { ...opts.tabBarStyle, minHeight: 72 } }}>
      <Tab.Screen name="buy" component={BuyTab} options={{ title: t("tab.buy") }} />
      <Tab.Screen name="cash" component={CashScreen} options={{ title: t("tab.cash") }} />
      <Tab.Screen name="handover" component={HandoverScreen} options={{ title: t("tab.handover") }} />
      <Tab.Screen name="profile" options={{ title: t("tab.profile") }}>{() => <ProfileScreen size="L" />}</Tab.Screen>
    </Tab.Navigator>
  );
}
