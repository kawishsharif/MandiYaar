import { useState } from "react";
import type { Stop } from "@mandiyaar/shared";
import { useI18n } from "../i18n";
import { Tab, useTabOptions } from "./RoleNavigator";
import ProfileScreen from "../screens/Profile";
import { RunScreen, StopScreen } from "../screens/Driver";

function RunTab() { // D1 -> D4/D5
  const [stop, setStop] = useState<Stop | null>(null);
  const [rev, setRev] = useState(0);
  return stop ? <StopScreen stop={stop} onDone={() => { setStop(null); setRev((r) => r + 1); }} /> : <RunScreen key={rev} onOpen={setStop} />;
}
export default function DriverTabs() {
  const { t } = useI18n(); const opts = useTabOptions();
  return (
    <Tab.Navigator screenOptions={{ ...opts, tabBarStyle: { ...opts.tabBarStyle, minHeight: 72 } }}>
      <Tab.Screen name="run" component={RunTab} options={{ title: t("tab.run") }} />
      <Tab.Screen name="profile" options={{ title: t("tab.profile") }}>{() => <ProfileScreen size="L" />}</Tab.Screen>
    </Tab.Navigator>
  );
}
