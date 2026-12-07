import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useI18n } from "../i18n";
import { Tab, tabIcon, useTabOptions } from "./RoleNavigator";
import type { ClientStack } from "./types";
import { KhataScreen, NotificationsScreen, OrderDetailScreen, OrdersScreen, PayScreen } from "../screens/client/Account";
import { CartScreen, CatalogScreen, HomeScreen, OrderPlacedScreen, ProductScreen } from "../screens/client/Shop";
import { BillsScreen, StandingScreen } from "../screens/client/More";
import { AwaitingPaymentScreen, ReportScreen, StandingEditScreen, VoiceScreen } from "../screens/client/Extra";
import ProfileScreen from "../screens/Profile";

const Stack = createNativeStackNavigator<ClientStack>();
function Tabs() {
  const { t } = useI18n(); const opts = useTabOptions();
  return (
    <Tab.Navigator screenOptions={opts}>
      <Tab.Screen name="home" component={HomeScreen as never} options={{ title: t("tab.home"), tabBarIcon: tabIcon("home") }} />
      <Tab.Screen name="catalog" component={CatalogScreen as never} options={{ title: t("tab.catalog"), tabBarIcon: tabIcon("grid") }} />
      <Tab.Screen name="orders" component={OrdersScreen as never} options={{ title: t("tab.orders"), tabBarIcon: tabIcon("orders") }} />
      <Tab.Screen name="khata" component={KhataScreen as never} options={{ title: t("tab.khata"), tabBarIcon: tabIcon("wallet") }} />
      <Tab.Screen name="profile" component={ProfileScreen as never} options={{ title: t("tab.profile"), tabBarIcon: tabIcon("person") }} />
    </Tab.Navigator>
  );
}
export default function ClientTabs() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={Tabs} />
      <Stack.Screen name="Cart" component={CartScreen} />
      <Stack.Screen name="Product" component={ProductScreen} options={{ presentation: "transparentModal", animation: "fade" }} />
      <Stack.Screen name="OrderPlaced" component={OrderPlacedScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
      <Stack.Screen name="Pay" component={PayScreen} />
      <Stack.Screen name="Standing" component={StandingScreen} />
      <Stack.Screen name="StandingEdit" component={StandingEditScreen} />
      <Stack.Screen name="Report" component={ReportScreen} />
      <Stack.Screen name="Voice" component={VoiceScreen} />
      <Stack.Screen name="AwaitingPayment" component={AwaitingPaymentScreen} />
      <Stack.Screen name="Bills" component={BillsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
    </Stack.Navigator>
  );
}
