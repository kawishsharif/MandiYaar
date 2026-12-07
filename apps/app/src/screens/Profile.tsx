import { View } from "react-native";
import { useAuth } from "../auth";
import { useI18n } from "../i18n";
import { queue, useQueue } from "../data/services";
import { useTheme, type Mode } from "../theme";
import { Button, Card, Chip, Screen } from "../ui/kit";
import { Text, Ltr } from "../ui/Text";
import type { MessageKey } from "@mandiyaar/shared";

// C20 Profile (shared by every role): language, theme, logout.
export default function ProfileScreen({ size = "M" }: { size?: "M" | "L" }) {
  const { t, locale, setLocale } = useI18n(); const { mode, setMode } = useTheme(); const { logout, session } = useAuth(); const { pending } = useQueue();
  return (
    <Screen title={t("profile.title")}>
      <Ltr variant="bodyL">{session?.phone}</Ltr>
      <Text variant="h2">{t("profile.language")}</Text>
      <View style={{ flexDirection: "row", gap: 8 }}><Chip label="English" selected={locale === "en"} onPress={() => void setLocale("en")} /><Chip label="اردو" selected={locale === "ur"} onPress={() => void setLocale("ur")} /></View>
      <Text variant="h2">{t("profile.theme")}</Text>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {(["auto", "light", "dark"] as Mode[]).map((m) => <Chip key={m} label={t(`profile.theme.${m}` as MessageKey)} selected={mode === m} onPress={() => setMode(m)} />)}
      </View>
      {pending > 0 && <Card tone="warning"><Text variant="body">{t("profile.logoutWarn", { n: pending })}</Text><Button size={size} kind="secondary" label={t("common.retry")} onPress={() => void queue.flush()} /></Card>}
      {/* Logout clears local data only after the offline queue has synced. */}
      <Button size={size} kind="secondary" disabled={pending > 0} label={t("profile.logout")} onPress={() => void logout()} />
    </Screen>
  );
}
