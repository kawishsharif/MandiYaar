import { useState } from "react";
import { Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { formatPhone, isValidPhone, isValidPin, normalizePhone, type LoginError, type MessageKey } from "@mandiyaar/shared";
import { useAuth } from "../auth";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";
import { Button, Card, Input } from "../ui/kit";
import { Text } from "../ui/Text";

// Real support number comes from admin settings (A25); env is the interim source. Never hard-code it.
const supportPhone = process.env.EXPO_PUBLIC_SUPPORT_PHONE ?? "—";

// C2 Login. Same screen for every role; the server decides which home opens. States: b wrong PIN, c locked, d blocked, + pending/rejected/network.
export default function LoginScreen() {
  const { t, locale, setLocale } = useI18n(); const { colors } = useTheme(); const { login } = useAuth();
  const [phone, setPhone] = useState(""); const [pin, setPin] = useState("");
  const [touched, setTouched] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState<LoginError | null>(null);
  const submit = async () => {
    setTouched(true);
    if (busy || !isValidPhone(phone) || !isValidPin(pin)) return;
    setBusy(true); setError(null);
    try { const r = await login(normalizePhone(phone), pin); if (!r.ok) setError(r.error); } catch { setError("network"); } finally { setBusy(false); }
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ padding: 16, gap: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t("nav.language")} onPress={() => void setLocale(locale === "en" ? "ur" : "en")} style={{ alignSelf: "flex-end", minHeight: 48, justifyContent: "center", paddingHorizontal: 12 }}>
          <Text variant="buttonM" color={colors.primary}>{t("nav.language")}</Text></Pressable>
        <Text variant="h1" accessibilityRole="header">{t("login.title")}</Text>
        {error && <Card tone={error === "pending" ? "warning" : "danger"}><Text accessibilityRole="alert" variant="body">{t(`login.error.${error}` as MessageKey, { phone: supportPhone })}</Text></Card>}
        <Input label={t("login.phone")} keyboardType="number-pad" autoComplete="tel" placeholder={t("login.phoneHint")} value={phone} maxLength={13}
          onChangeText={(v) => setPhone(formatPhone(v.replace(/[^\d\s-]/g, "")))} error={touched && !isValidPhone(phone) ? t("login.error.phone") : null} />
        <Input label={t("login.pin")} keyboardType="number-pad" secureTextEntry maxLength={4} value={pin}
          onChangeText={(v) => setPin(v.replace(/\D/g, ""))} error={touched && !isValidPin(pin) ? t("login.error.pin") : null} />
        <Button size="L" label={t("login.submit")} loading={busy} onPress={submit} />
      </View>
    </SafeAreaView>
  );
}
