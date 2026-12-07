import { useEffect, useRef, type ReactNode } from "react";
import { ActivityIndicator, Animated, Pressable, ScrollView, StyleSheet, TextInput, View, type TextInputProps, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { radius, type MessageKey } from "@mandiyaar/shared";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";
import { Icon } from "./Icon";
import { Text } from "./Text";

/** Touch target: 48 on client screens, 56 on mandi/driver (guide 3.3). */
export type Size = "M" | "L";
export const targetFor = (s: Size) => (s === "L" ? 56 : 48);

export function Button({ label, onPress, kind = "primary", size = "M", loading, disabled, style, a11y }: {
  label: string; onPress: () => void; kind?: "primary" | "secondary" | "ghost" | "destructive"; size?: Size; loading?: boolean; disabled?: boolean; style?: ViewStyle; a11y?: string }) {
  const { colors } = useTheme();
  const bg = disabled ? colors.disabledBg : kind === "primary" ? colors.primary : kind === "destructive" ? colors.danger : "transparent";
  const fg = disabled ? colors.disabledText : kind === "primary" ? colors.onPrimary : kind === "destructive" ? colors.onDanger : colors.primary;
  const border = kind === "secondary" ? (disabled ? colors.disabledBg : colors.primary) : "transparent";
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y ?? label} accessibilityState={{ disabled: !!disabled || !!loading, busy: !!loading }}
      disabled={disabled || loading} // blocks double taps while loading
      onPress={onPress} style={({ pressed }) => [s.btn, { minHeight: targetFor(size), backgroundColor: pressed && kind === "primary" ? colors.primaryPressed : bg, borderColor: border }, style]}>
      {loading && <ActivityIndicator color={fg} style={{ marginEnd: 8 }} />}
      <Text variant={size === "L" ? "buttonL" : "buttonM"} color={fg}>{label}</Text>
    </Pressable>
  );
}

export function Input({ label, error, size = "M", ...p }: TextInputProps & { label: string; error?: string | null; size?: Size }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text variant="body" style={{ fontWeight: "600" }}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.textMuted}
        {...p} style={[s.input, { minHeight: targetFor(size), borderColor: error ? colors.danger : colors.borderStrong, backgroundColor: colors.surface, color: colors.text }]} />
      {error ? <Text variant="caption" color={colors.danger}>{error}</Text> : null}
    </View>
  );
}

export const Card = ({ children, style, tone }: { children: ReactNode; style?: ViewStyle; tone?: "warning" | "danger" | "accent" | "primary" }) => {
  const { colors } = useTheme();
  const bg = tone === "warning" ? colors.warningSoft : tone === "danger" ? colors.dangerSoft : tone === "accent" ? colors.accentSoft : tone === "primary" ? colors.primarySoft : colors.surface;
  return <View style={[{ backgroundColor: bg, borderColor: colors.border, borderWidth: 1, borderRadius: radius.card, padding: 16, gap: 8 }, style]}>{children}</View>;
};

/** Status pill: colour + text, never colour alone. */
export function StatusPill({ status }: { status: "placed" | "confirmed" | "outForDelivery" | "delivered" | "cancelled" | "pending" | "verified" | "rejected" }) {
  const { colors } = useTheme(); const { t } = useI18n();
  const m = { placed: ["primarySoft", "primary"], confirmed: ["primarySoft", "primary"], outForDelivery: ["warningSoft", "warningStrong"], delivered: ["successSoft", "successStrong"],
    cancelled: ["disabledBg", "textMuted"], pending: ["warningSoft", "warningStrong"], verified: ["successSoft", "successStrong"], rejected: ["dangerSoft", "danger"] } as const;
  const [bg, fg] = m[status];
  return <View style={[s.pill, { backgroundColor: colors[bg] }]}><Text variant="caption" color={colors[fg]} style={{ fontWeight: "600" }}>{t(`status.${status}` as MessageKey)}</Text></View>;
}

export function Skeleton({ h = 72, style }: { h?: number; style?: ViewStyle }) {
  const { colors } = useTheme(); const a = useRef(new Animated.Value(0.5)).current;
  useEffect(() => { const l = Animated.loop(Animated.sequence([Animated.timing(a, { toValue: 1, duration: 700, useNativeDriver: true }), Animated.timing(a, { toValue: 0.5, duration: 700, useNativeDriver: true })])); l.start(); return () => l.stop(); }, [a]);
  return <Animated.View accessibilityLabel="loading" style={[{ height: h, borderRadius: radius.card, backgroundColor: colors.disabledBg, opacity: a }, style]} />;
}
export const SkeletonList = ({ n = 4, h }: { n?: number; h?: number }) => <View style={{ gap: 12 }}>{Array.from({ length: n }, (_, i) => <Skeleton key={i} h={h} />)}</View>;

export function EmptyState({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return <View style={{ alignItems: "center", gap: 16, paddingVertical: 48 }}><Text variant="h2" style={{ textAlign: "center" }}>{title}</Text>{action && onAction ? <Button label={action} onPress={onAction} /> : null}</View>;
}
export function ErrorState({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n(); // plain message + Retry, never raw error codes
  return <EmptyState title={t("state.error")} action={t("common.retry")} onAction={onRetry} />;
}

export function Screen({ title, children, scroll = true, right }: { title?: string; children: ReactNode; scroll?: boolean; right?: ReactNode }) {
  const { colors } = useTheme();
  const body = <View style={{ padding: 16, gap: 16 }}>{children}</View>;
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg }}>
      {title ? <View style={s.header}><Text variant="h1" accessibilityRole="header" style={{ flex: 1 }}>{title}</Text>{right}</View> : null}
      {scroll ? <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>{body}</ScrollView> : body}
    </SafeAreaView>
  );
}

export function QtyStepper({ value, step, min, onChange, size = "M", a11yLabel }: { value: number; step: number; min: number; onChange: (v: number) => void; size?: Size; a11yLabel: string }) {
  const { colors } = useTheme(); const t = targetFor(size);
  const Btn = ({ sign }: { sign: -1 | 1 }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${a11yLabel} ${sign > 0 ? "+" : "−"}`} onPress={() => onChange(Math.max(min, +(value + sign * step).toFixed(2)))}
      disabled={sign < 0 && value <= min} style={[s.step, { width: t, height: t, borderColor: colors.primary, opacity: sign < 0 && value <= min ? 0.4 : 1 }]}>
      <Text variant="h2" color={colors.primary}>{sign > 0 ? "+" : "−"}</Text>
    </Pressable>);
  return <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><Btn sign={-1} /><Text variant="bodyL" style={{ minWidth: 44, textAlign: "center", fontWeight: "600" }}>{value}</Text><Btn sign={1} /></View>;
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[s.chip, { backgroundColor: selected ? colors.primarySoft : colors.surface, borderColor: selected ? colors.primary : colors.border }]}>
    {selected && <Icon name="check" size={18} color={colors.primary} />}<Text variant="body" color={selected ? colors.primary : colors.text} style={{ fontWeight: "600" }}>{label}</Text></Pressable>;
}

const s = StyleSheet.create({
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingHorizontal: 22, borderRadius: radius.card, borderWidth: 1.5 },
  input: { borderWidth: 1.5, borderRadius: radius.input, paddingHorizontal: 14, fontSize: 16 },
  pill: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 2, borderRadius: radius.full },
  header: { paddingHorizontal: 16, paddingTop: 8, flexDirection: "row", alignItems: "center", gap: 8 },
  step: { borderWidth: 1.5, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
  chip: { minHeight: 48, flexDirection: "row", gap: 6, paddingHorizontal: 16, borderRadius: radius.full, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
});
