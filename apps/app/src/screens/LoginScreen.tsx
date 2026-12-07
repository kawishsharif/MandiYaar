import { useRef, useState } from "react";
import { Linking, Pressable, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { isValidPhone, isValidPin, radius, type LoginError, type MessageKey } from "@mandiyaar/shared";
import { useAuth } from "../auth";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";
import { Button, Card } from "../ui/kit";
import { Wordmark } from "../ui/layout";
import { StateScreen } from "../ui/StateScreen";
import { Text, Ltr } from "../ui/Text";

// Real support number/email come from admin settings (A25); env is the interim source. Never hard-code them.
const supportPhone = process.env.EXPO_PUBLIC_SUPPORT_PHONE ?? "";
const supportEmail = process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? "";

// C2 Login (+ C2b wrong PIN, C2c too many tries, C2d blocked). Same screen for every role; the server decides which home opens.
export default function LoginScreen({ onSignUp }: { onSignUp?: () => void }) {
  const { t } = useI18n(); const { colors } = useTheme(); const { login } = useAuth();
  const [digits, setDigits] = useState(""); // 10 digits after +92, e.g. 3001234567
  const [pin, setPin] = useState(""); const [touched, setTouched] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState<LoginError | null>(null);
  const pinRef = useRef<TextInput>(null);
  const phone = digits ? `0${digits}` : ""; const shown = digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits;
  const submit = async () => {
    setTouched(true);
    if (busy || !isValidPhone(phone) || !isValidPin(pin)) return;
    setBusy(true); setError(null);
    try { const r = await login(phone, pin); if (!r.ok) { setError(r.error); setPin(""); } } catch { setError("network"); } finally { setBusy(false); }
  };
  const phoneBad = touched && !isValidPhone(phone); const pinBad = (touched && !isValidPin(pin)) || error === "wrongPin";
  const err: LoginError | null = error; const full = err && err !== "network" && err !== "server" ? err : null;
  if (full) return <StateScreen header={t("s.login")} tone={full === "pending" ? "warning" : full === "locked" ? "warning" : "danger"} heading={t(`s.${full}.title` as MessageKey)} body={t(`login.error.${full}` as MessageKey, { phone: supportPhone || "—" })}
    primary={{ label: t("s.tryAgain"), onPress: () => setError(null) }} secondary={supportPhone ? { label: t("s.callSupport"), onPress: () => void Linking.openURL(`tel:${supportPhone}`) } : undefined} onBack={() => setError(null)} />;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1, padding: 16, gap: 12 }}>
        <View style={{ alignItems: "center", paddingVertical: 16 }}><Wordmark size={40} /></View>
        {error && <Card tone={error === "pending" ? "warning" : "danger"}><Text accessibilityRole="alert" variant="body">{t(`login.error.${error}` as MessageKey, { phone: supportPhone || "—" })}</Text></Card>}
        <Text variant="body" style={{ fontWeight: "600" }}>{t("login.phoneLabel")}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 56, paddingHorizontal: 14, borderRadius: radius.input, borderWidth: 1.5, borderColor: phoneBad ? colors.danger : colors.borderStrong, backgroundColor: colors.surface }}>
          <Ltr variant="bodyL" muted>+92</Ltr>
          <TextInput accessibilityLabel={t("login.phoneLabel")} keyboardType="number-pad" autoComplete="tel" maxLength={11} value={shown} placeholder="300 1234567" placeholderTextColor={colors.textMuted}
            onChangeText={(v) => { const d = v.replace(/\D/g, "").slice(0, 10); setDigits(d); if (d.length === 10) pinRef.current?.focus(); }}
            style={{ flex: 1, fontSize: 17, color: colors.text, textAlign: "left", writingDirection: "ltr" }} />
        </View>
        {phoneBad && <Text variant="caption" color={colors.danger}>{t("login.error.phone")}</Text>}
        <Text variant="body" style={{ fontWeight: "600", marginStart: 24, marginTop: 4 }}>{t("login.pinLabel")}</Text>
        <Pressable accessibilityLabel={t("login.pinLabel")} onPress={() => pinRef.current?.focus()} style={{ flexDirection: "row", justifyContent: "center", gap: 8 }}>
          {[0, 1, 2, 3].map((i) => <View key={i} style={{ width: 56, height: 56, borderRadius: radius.input, borderWidth: 1.5, borderColor: pinBad ? colors.danger : colors.borderStrong, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}>
            {pin[i] ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.text }} /> : null}</View>)}
        </Pressable>
        <TextInput ref={pinRef} value={pin} onChangeText={(v) => setPin(v.replace(/\D/g, "").slice(0, 4))} keyboardType="number-pad" secureTextEntry maxLength={4} style={{ position: "absolute", opacity: 0, height: 1, width: 1 }} accessibilityLabel={t("login.pinLabel")} />
        {pinBad && <Text variant="caption" color={colors.danger} style={{ textAlign: "center" }}>{error === "wrongPin" ? t("login.error.wrongPin") : t("login.error.pin")}</Text>}
        <Pressable accessibilityRole="link" disabled={!supportPhone} onPress={() => void Linking.openURL(`tel:${supportPhone}`)} style={{ minHeight: 48, alignItems: "center", justifyContent: "center" }}>
          <Text variant="body" color={colors.primary} style={{ fontWeight: "500" }}>{t("login.forgot")}</Text></Pressable>
        {onSignUp && <Pressable accessibilityRole="link" onPress={onSignUp} style={{ minHeight: 48, alignItems: "center", justifyContent: "center" }}><Text variant="body" color={colors.primary} style={{ fontWeight: "500" }}>{t("signup.link")}</Text></Pressable>}
        {(supportPhone || supportEmail) ? <Card><Text variant="body" muted>{t("login.support")}</Text>{supportPhone ? <Ltr variant="h2" style={{ fontWeight: "700" }}>{supportPhone}</Ltr> : null}{supportEmail ? <Text variant="body">{supportEmail}</Text> : null}</Card> : null}
      </View>
      <View style={{ padding: 16, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border }}><Button size="L" label={t("login.submitBtn")} loading={busy} onPress={submit} /></View>
    </SafeAreaView>
  );
}
