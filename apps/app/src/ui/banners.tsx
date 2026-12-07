import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Linking, Pressable, View } from "react-native";
import { getCutoff, overLimit, nearLimit, splitHm, formatMoney } from "@mandiyaar/shared";
import { useQueue, useServerNow } from "../data/services";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";
import { Button, Card, targetFor, type Size } from "./kit";
import { Text } from "./Text";

/** Offline bar: Offline / Syncing / Synced (hides after 2 s). Top of every screen in the app. */
export function OfflineBar() {
  const { t } = useI18n(); const { colors } = useTheme(); const { state, pending } = useQueue();
  const [showSynced, setShow] = useState(false);
  useEffect(() => { if (state === "synced") { setShow(true); const id = setTimeout(() => setShow(false), 2000); return () => clearTimeout(id); } setShow(false); }, [state]);
  if (state === "synced" && !showSynced) return null;
  const map = { offline: [colors.warningSoft, colors.warningStrong, "offline.offline"], syncing: [colors.primarySoft, colors.primary, "offline.syncing"],
    synced: [colors.successSoft, colors.successStrong, "offline.synced"], failed: [colors.dangerSoft, colors.danger, "offline.failed"] } as const;
  const [bg, fg, key] = map[state];
  return <View accessibilityLiveRegion="polite" style={{ backgroundColor: bg, paddingVertical: 6, paddingHorizontal: 16 }}>
    <Text variant="caption" color={fg} style={{ fontWeight: "600" }}>{t(key)}{pending ? ` · ${t("offline.pending", { n: pending })}` : ""}</Text></View>;
}

/** Cutoff banner: Countdown -> Closing soon (last 60 min, warning colour) -> Closed. Uses SERVER time. */
export function CutoffBanner() {
  const { t } = useI18n(); const { colors } = useTheme(); const now = useServerNow(15_000);
  const c = getCutoff(now); const { h, m } = splitHm(c.msLeft);
  const [bg, fg, text] = c.state === "countdown" ? [colors.primarySoft, colors.primary, t("cutoff.banner.countdown", { h, m })]
    : c.state === "closing-soon" ? [colors.warningSoft, colors.warningStrong, t("cutoff.banner.closing", { h, m })] : [colors.accentSoft, colors.accentStrong, t("cutoff.banner.closed")];
  return <View accessibilityLiveRegion="polite" style={{ backgroundColor: bg, borderRadius: 12, padding: 12 }}><Text variant="body" color={fg} style={{ fontWeight: "600" }}>{text}</Text></View>;
}

export function BalanceCard({ balance, limit }: { balance: number; limit: number }) {
  const { t, locale } = useI18n(); const { colors } = useTheme();
  const over = overLimit(balance, limit), near = nearLimit(balance, limit);
  return (
    <Card tone={over ? "danger" : near ? "warning" : undefined}>
      <Text variant="caption" muted>{t("khata.balance")}</Text>
      <Text variant="numberXL" color={over ? colors.danger : undefined}>{formatMoney(balance, locale)}</Text>
      {limit > 0 && <Text variant="caption" muted>{t("c.home.limit", { limit: formatMoney(limit, locale) })}</Text>}
      {(over || near) && <Text variant="body" color={over ? colors.danger : colors.warningStrong} style={{ fontWeight: "600" }}>{over ? t("khata.overLimit") : t("khata.nearLimit")}</Text>}
    </Card>);
}

// ---- Toast: Success / Error / Info / Undo. Undo stays 5 s. ----
type ToastKind = "success" | "error" | "info";
const ToastCtx = createContext<(msg: string, o?: { kind?: ToastKind; undo?: () => void }) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const { colors } = useTheme(); const { t } = useI18n();
  const [toast, setToast] = useState<{ msg: string; kind: ToastKind; undo?: () => void } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((msg: string, o: { kind?: ToastKind; undo?: () => void } = {}) => {
    setToast({ msg, kind: o.kind ?? "info", undo: o.undo }); clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), o.undo ? 5000 : 3000);
  }, []);
  const bg = toast?.kind === "error" ? colors.danger : toast?.kind === "success" ? colors.success : colors.text;
  return <ToastCtx.Provider value={show}>{children}
    {toast && <View accessibilityLiveRegion="assertive" style={{ position: "absolute", start: 16, end: 16, bottom: 88, backgroundColor: bg, borderRadius: 12, padding: 14, flexDirection: "row", alignItems: "center", gap: 12 }}>
      <Text variant="body" color={colors.bg} style={{ flex: 1 }}>{toast.msg}</Text>
      {toast.undo && <Pressable accessibilityRole="button" onPress={() => { toast.undo?.(); setToast(null); }} style={{ minHeight: 48, justifyContent: "center" }}><Text variant="buttonM" color={colors.warning}>{t("common.undo")}</Text></Pressable>}
    </View>}</ToastCtx.Provider>;
}

/** Permission-denied screen content (S4 / M13 / D14-15): explain why and link to phone settings. */
export function PermissionDenied({ size = "M" }: { size?: Size }) {
  const { t } = useI18n(); void targetFor;
  return <Card tone="warning"><Text variant="h2">{t("photo.denied.title")}</Text><Text variant="body">{t("photo.denied.body")}</Text>
    <Button size={size} kind="secondary" label={t("photo.settings")} onPress={() => void Linking.openSettings()} /></Card>;
}
