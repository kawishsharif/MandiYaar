import { Linking, Pressable, View } from "react-native";
import { backend } from "@mandiyaar/shared";
import { useAuth } from "../auth";
import { useI18n } from "../i18n";
import { useAsync } from "../hooks/useAsync";
import { queue, useProfile, useQueue } from "../data/services";
import { useTheme, type Mode } from "../theme";
import { Icon, type IconName } from "../ui/Icon";
import { AppHeader, Page } from "../ui/layout";
import { Button, Card, Chip } from "../ui/kit";
import { Text, Ltr } from "../ui/Text";
import type { MessageKey } from "@mandiyaar/shared";

const supportPhone = process.env.EXPO_PUBLIC_SUPPORT_PHONE ?? ""; const supportEmail = process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? "";
const LinkRow = ({ icon, title, sub, onPress }: { icon: IconName; title: string; sub: string; onPress: () => void }) => {
  const { colors } = useTheme();
  return <Pressable accessibilityRole="button" onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: colors.surface, paddingHorizontal: 16, minHeight: 64, marginHorizontal: -16 }}>
    <Icon name={icon} color={colors.textMuted} /><View style={{ flex: 1 }}><Text variant="bodyL" style={{ fontWeight: "500" }}>{title}</Text><Text variant="caption" muted>{sub}</Text></View></Pressable>;
};

// C20 Profile (shared by every role): who you are, language, theme, support, logout. Clients also get Standing orders and Bills.
export default function ProfileScreen({ size = "M", navigation, onBack }: { onBack?: () => void; size?: "M" | "L"; navigation?: { getParent: () => { navigate: (n: string) => void } | undefined } }) {
  const { t, locale, setLocale } = useI18n(); const { mode, setMode, colors } = useTheme(); const { logout, session } = useAuth(); const { pending } = useQueue(); const { profile } = useProfile();
  const stack = navigation?.getParent(); const standing = useAsync(() => (stack ? backend.getStandingOrders() : Promise.resolve([])));
  return (
    <Page header={<AppHeader title={t("profile.title")} onBack={onBack} backLabel={t("common.back")} />}
      bottom={<>{pending > 0 && <Text variant="caption" muted style={{ textAlign: "center" }}>{t("profile.logoutWarn", { n: pending })}</Text>}
        {pending > 0 && <Button size={size} kind="secondary" label={t("common.retry")} onPress={() => void queue.flush()} />}
        <Button size={size} kind="ghost" disabled={pending > 0} label={t("profile.logout")} onPress={() => void logout()} /></>}>
      <Card style={{ gap: 4 }}>
        <Text variant="h1">{profile?.name ?? ""}</Text><Ltr variant="body">{session?.phone}</Ltr>
        {profile?.area ? <Text variant="caption" muted>{profile.area}</Text> : null}
        {profile ? <Text variant="caption" muted>{t("profile.editsAdmin")}</Text> : null}</Card>
      <Text variant="body" style={{ fontWeight: "600" }}>{t("profile.language")}</Text>
      <View style={{ flexDirection: "row", gap: 8 }}><Chip label="English" selected={locale === "en"} onPress={() => void setLocale("en")} /><Chip label="اردو" selected={locale === "ur"} onPress={() => void setLocale("ur")} /></View>
      <Text variant="body" style={{ fontWeight: "600" }}>{t("profile.theme")}</Text>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {(["auto", "light", "dark"] as Mode[]).map((m) => <Chip key={m} label={t(`profile.theme.${m}` as MessageKey)} selected={mode === m} onPress={() => setMode(m)} />)}
      </View>
      {stack && <><LinkRow icon="history" title={t("profile.standing")} sub={t("profile.standingSub", { n: standing.data?.length ?? 0 })} onPress={() => stack.navigate("Standing")} />
        <LinkRow icon="orders" title={t("profile.bills")} sub={t("profile.billsSub")} onPress={() => stack.navigate("Bills")} /></>}
      {(supportPhone || supportEmail) ? <Card style={{ gap: 4 }}><Text variant="caption" muted>{t("login.support")}</Text>
        {supportPhone ? <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(`tel:${supportPhone}`)}><Ltr variant="h1" style={{ fontWeight: "700", color: colors.text }}>{supportPhone}</Ltr></Pressable> : null}
        {supportEmail ? <Text variant="body">{supportEmail}</Text> : null}</Card> : null}
    </Page>
  );
}
