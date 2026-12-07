import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View, type ViewStyle } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { radius } from "@mandiyaar/shared";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";
import { Icon, type IconName } from "./Icon";
import { Text } from "./Text";

/** Brand mark placeholder; the owner's raster logo (Figma Logo/Mark) replaces this via assets once exported. */
export function LogoMark({ size = 40 }: { size?: number }) {
  const { colors } = useTheme();
  return <View accessibilityLabel="MandiYaar" style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }}><Icon name="leaf" size={size * 0.55} color={colors.onPrimary} /></View>;
}
export function Wordmark({ size = 44 }: { size?: number }) {
  const { colors } = useTheme();
  return <View style={{ alignItems: "center" }}><Text accessibilityRole="header" style={{ fontFamily: "Baloo2_800ExtraBold", fontSize: size, lineHeight: size * 1.15, color: colors.primary }}>MandiYaar</Text>
    <Text style={{ fontFamily: "NotoNastaliqUrdu_700Bold", fontSize: size * 0.4, lineHeight: size * 0.8, color: colors.primary }}>منڈی یار</Text></View>;
}

/** App header: optional back, title + subtitle, bell. Matches C6/C7/C9 frames. */
export function AppHeader({ title, subtitle, onBack, onBell, onSettings, leading, backLabel }: { onSettings?: () => void; title: string; subtitle?: string; onBack?: () => void; onBell?: () => void; leading?: ReactNode; backLabel?: string }) {
  const { colors } = useTheme();
  return (
    <View style={[s.header, { backgroundColor: colors.bg }]}>
      {onBack ? <Pressable accessibilityRole="button" accessibilityLabel={backLabel ?? "Back"} onPress={onBack} style={s.hit}><View style={{ transform: [{ scaleX: useI18n().locale === "ur" ? -1 : 1 }] }}><Icon name="back" /></View></Pressable> : leading}
      <View style={{ flex: 1 }}><Text variant="h2" style={{ fontWeight: "700" }} accessibilityRole="header">{title}</Text>{subtitle ? <Text variant="caption" muted>{subtitle}</Text> : null}</View>
      {onSettings ? <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={onSettings} style={s.hit}><Icon name="settings" /></Pressable> : null}
      {onBell ? <Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={onBell} style={s.hit}><Icon name="bell" /></Pressable> : null}
    </View>
  );
}

/** Screen with a header and an optional sticky bottom bar (cart bar / total + CTA) with elevation 1. */
export function Page({ header, children, bottom, fab, scroll = true }: { header?: ReactNode; children: ReactNode; bottom?: ReactNode; fab?: ReactNode; scroll?: boolean }) {
  const { colors } = useTheme(); const inset = useSafeAreaInsets();
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg }}>
      {header}
      {scroll ? <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 24 }}>{children}</ScrollView> : <View style={{ flex: 1, padding: 16, gap: 16 }}>{children}</View>}
      {fab ? <View pointerEvents="box-none" style={{ position: "absolute", end: 16, bottom: bottom ? 104 + inset.bottom * 0 : 24 }}>{fab}</View> : null}
      {bottom ? <View style={[s.bottom, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>{bottom}</View> : null}
    </SafeAreaView>
  );
}

/** Voice button FAB: only rendered when admin enabled the AI bot for this user. */
export function VoiceFab({ onPress, label }: { onPress: () => void; label: string }) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[s.fab, { backgroundColor: colors.primary }]}><Icon name="mic" color={colors.onPrimary} /></Pressable>;
}

/** Card with a rounded photo area. Product photos come from the backend; until then (or if missing) a category placeholder shows (guide 4). */
export function PhotoTile({ uri, size, rounded = 8 }: { uri?: string; size: number | "fill"; rounded?: number }) {
  const { colors } = useTheme();
  const st: ViewStyle = size === "fill" ? { width: "100%", aspectRatio: 1 } : { width: size, height: size };
  return <View style={[st, { borderRadius: rounded, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center", overflow: "hidden" }]}><Icon name="leaf" size={typeof size === "number" ? size * 0.4 : 40} color={colors.primary} /></View>;
}
export const Pill = ({ icon, text, tone = "primary" }: { icon?: IconName; text: string; tone?: "primary" | "success" | "warning" | "danger" }) => {
  const { colors } = useTheme(); const bg = { primary: colors.primarySoft, success: colors.successSoft, warning: colors.warningSoft, danger: colors.dangerSoft }[tone]; const fg = { primary: colors.primary, success: colors.successStrong, warning: colors.warningStrong, danger: colors.danger }[tone];
  return <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: bg, borderRadius: radius.card, paddingHorizontal: 12, minHeight: 48 }}>{icon && <Icon name={icon} size={20} color={fg} />}<Text variant="body" color={fg} style={{ fontWeight: "600", flex: 1 }}>{text}</Text></View>;
};
export const useToggle = (v = false) => { const [x, set] = useState(v); return [x, () => set((p) => !p)] as const; };

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  hit: { minWidth: 48, minHeight: 48, alignItems: "center", justifyContent: "center" },
  bottom: { padding: 16, gap: 8, borderTopWidth: 1, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: -2 }, elevation: 6 },
  fab: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", elevation: 6, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
});
export { ScrollView as _sv };
