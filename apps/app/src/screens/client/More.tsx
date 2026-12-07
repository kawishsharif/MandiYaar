import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback } from "react";
import { Pressable, Switch, View } from "react-native";
import { backend, formatMoney, type StandingOrder } from "@mandiyaar/shared";
import { useAsync } from "../../hooks/useAsync";
import { useI18n } from "../../i18n";
import { useTheme } from "../../theme";
import { useToast } from "../../ui/banners";
import { Icon } from "../../ui/Icon";
import { AppHeader, Page } from "../../ui/layout";
import { Button, Card, EmptyState, ErrorState, SkeletonList, StatusPill } from "../../ui/kit";
import { Text } from "../../ui/Text";
import type { ClientStack } from "../../navigation/types";

type P<K extends keyof ClientStack> = NativeStackScreenProps<ClientStack, K>;
const DAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]; const DAYS_UR = ["اتوار", "پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ"];
const dayLabel = (days: number[], ur: boolean) => { const n = ur ? DAYS_UR : DAYS_EN; const s = [...days].sort(); return s.length > 2 && s.every((d, i) => i === 0 || d === s[i - 1] + 1) ? `${n[s[0]]}–${n[s[s.length - 1]]}` : s.map((d) => n[d]).join(", "); };

// C13 Standing orders (+ C13b empty). Toggle pauses/resumes a schedule.
export function StandingScreen({ navigation }: P<"Standing">) {
  const { t, locale } = useI18n(); const { colors } = useTheme(); const toast = useToast(); const r = useAsync(() => backend.getStandingOrders()); const reload = r.reload; useFocusEffect(useCallback(() => { reload(); }, [reload]));
  const toggle = async (o: StandingOrder, v: boolean) => { try { await backend.saveStandingOrder({ ...o, active: v }); r.reload(); } catch { toast(t("state.error"), { kind: "error" }); } };
  return (
    <Page header={<AppHeader title={t("standing.title")} onBack={() => navigation.goBack()} backLabel={t("common.back")} />}
      bottom={<Button size="L" label={t("standing.add")} onPress={() => toast(t("voice.soon"))} />}>
      {r.loading && !r.data ? <SkeletonList n={2} /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> : !r.data?.length ? <EmptyState title={t("standing.title")} /> :
        r.data.map((o, i) => <View key={o.id} style={{ gap: 8 }}>
          <Card style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><Pressable accessibilityRole="button" style={{ flex: 1, minHeight: 48, justifyContent: "center" }} onPress={() => navigation.navigate("StandingEdit", { id: o.id })}><Text variant="bodyL">{t("standing.name", { n: i + 1 })}</Text></Pressable>
            <Switch accessibilityLabel={t("standing.name", { n: i + 1 })} value={o.active} onValueChange={(v) => void toggle(o, v)} trackColor={{ true: colors.primary, false: colors.disabledBg }} thumbColor="#ffffff" {...({ activeThumbColor: "#ffffff" } as object)} /></Card>
          <Text variant="body" muted>{t("standing.meta", { days: dayLabel(o.days, locale === "ur"), n: o.lines.length })}</Text></View>)}
    </Page>
  );
}

// C18 Bills (+ C18b empty)
export function BillsScreen({ navigation }: P<"Bills">) {
  const { t, locale } = useI18n(); const { colors } = useTheme(); const r = useAsync(() => backend.getBills());
  return (
    <Page header={<AppHeader title={t("bills.title")} onBack={() => navigation.goBack()} backLabel={t("common.back")} />}>
      {r.loading && !r.data ? <SkeletonList n={2} /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> : !r.data?.length ? <EmptyState title={t("bills.empty")} /> :
        r.data.map((b) => <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`${b.period} ${t("bills.download")}`}><Card style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <Icon name="orders" color={colors.textMuted} /><View style={{ flex: 1 }}><Text variant="bodyL" style={{ fontWeight: "500" }}>{b.period}</Text><Text variant="caption" muted>{t("bills.download")}</Text></View>
          <View style={{ alignItems: "flex-end", gap: 4 }}><Text variant="h2" style={{ fontWeight: "700" }}>{formatMoney(b.amount, locale)}</Text><StatusPill status={b.status === "paid" ? "verified" : b.status === "due" ? "pending" : "rejected"} /></View></Card></Pressable>)}
    </Page>
  );
}
