import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { formatPhone, isValidPhone, isValidPin, normalizePhone, radius, type LoginError, type MessageKey } from "@mandiyaar/shared";
import { useAuth } from "../auth";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";

// C2 Login. Same screen for every role; the server decides which home opens.
export default function LoginScreen() {
  const { t, locale, setLocale } = useI18n();
  const { colors } = useTheme();
  const { login } = useAuth();
  const [phone, setPhone] = useState(""); const [pin, setPin] = useState("");
  const [touched, setTouched] = useState(false); const [busy, setBusy] = useState(false);
  const [error, setError] = useState<LoginError | null>(null);
  const phoneBad = touched && !isValidPhone(phone); const pinBad = touched && !isValidPin(pin);

  const submit = async () => {
    setTouched(true);
    if (busy || !isValidPhone(phone) || !isValidPin(pin)) return;
    setBusy(true); setError(null);
    try { const r = await login(normalizePhone(phone), pin); if (!r.ok) setError(r.error); }
    catch { setError("network"); } finally { setBusy(false); }
  };
  const input = [s.input, { borderColor: colors.borderStrong, backgroundColor: colors.surface, color: colors.text }];
  return (
    <View style={[s.screen, { backgroundColor: colors.bg }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={t("nav.language")} onPress={() => setLocale(locale === "en" ? "ur" : "en")} style={s.lang}>
        <Text style={{ color: colors.primary, fontWeight: "600" }}>{t("nav.language")}</Text>
      </Pressable>
      <Text style={[s.title, { color: colors.text }]}>{t("login.title")}</Text>
      {error && <Text accessibilityRole="alert" style={[s.alert, { backgroundColor: colors.dangerSoft, color: colors.danger }]}>{t(`login.error.${error}` as MessageKey, { phone: "—" })}</Text>}
      <Text style={[s.label, { color: colors.text }]}>{t("login.phone")}</Text>
      <TextInput style={input} keyboardType="number-pad" autoComplete="tel" placeholder={t("login.phoneHint")} placeholderTextColor={colors.textMuted}
        value={phone} maxLength={13} onChangeText={(v) => setPhone(formatPhone(v.replace(/[^\d\s-]/g, "")))} />
      {phoneBad && <Text style={[s.err, { color: colors.danger }]}>{t("login.error.phone")}</Text>}
      <Text style={[s.label, { color: colors.text }]}>{t("login.pin")}</Text>
      <TextInput style={input} keyboardType="number-pad" secureTextEntry maxLength={4} value={pin} onChangeText={(v) => setPin(v.replace(/\D/g, ""))} />
      {pinBad && <Text style={[s.err, { color: colors.danger }]}>{t("login.error.pin")}</Text>}
      <Pressable accessibilityRole="button" disabled={busy} onPress={submit} style={[s.btn, { backgroundColor: busy ? colors.disabledBg : colors.primary }]}>
        {busy ? <ActivityIndicator color={colors.primary} /> : <Text style={{ color: colors.onPrimary, fontWeight: "600", fontSize: 17 }}>{t("login.submit")}</Text>}
      </Pressable>
    </View>
  );
}
const s = StyleSheet.create({
  screen: { flex: 1, padding: 16, paddingTop: 64, gap: 8 },
  lang: { position: "absolute", top: 24, end: 16, minHeight: 48, justifyContent: "center", paddingHorizontal: 12 },
  title: { fontSize: 24, lineHeight: 32, fontWeight: "700", marginBottom: 8 },
  label: { fontSize: 15, fontWeight: "600", marginTop: 8 },
  input: { minHeight: 48, borderWidth: 1.5, borderRadius: radius.input, paddingHorizontal: 14, fontSize: 16, textAlign: "left" },
  err: { fontSize: 13 }, alert: { padding: 12, borderRadius: radius.card, fontSize: 14, lineHeight: 20 },
  btn: { minHeight: 56, borderRadius: radius.card, alignItems: "center", justifyContent: "center", marginTop: 16 },
});
