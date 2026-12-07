import { useState } from "react";
import { Linking, Pressable, TextInput, View } from "react-native";
import { isValidPhone } from "@mandiyaar/shared";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";
import { Icon, type IconName } from "../ui/Icon";
import { AppHeader, Page } from "../ui/layout";
import { Button, Card, Chip, Input } from "../ui/kit";
import { Text, Ltr } from "../ui/Text";
import type { MessageKey } from "@mandiyaar/shared";

type Kind = "business" | "household" | "work";
const supportPhone = process.env.EXPO_PUBLIC_SUPPORT_PHONE ?? ""; const supportEmail = process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? "";

/**
 * C3 role -> C4 / C4b / C4c form -> C5 pending. Not connected to a backend yet: the form validates and shows C5, but nothing is sent
 * until the real sign-up endpoint exists (see README, "Not built").
 */
export default function SignUp({ onBack }: { onBack: () => void }) {
  const { t } = useI18n(); const { colors } = useTheme();
  const [kind, setKind] = useState<Kind>("business"); const [step, setStep] = useState<"role" | "form" | "pending">("role");
  const [f, setF] = useState({ name: "", owner: "", phone: "", cnic: "", address: "", type: "hotel", job: "driver" }); const [touched, setTouched] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const digits = f.phone.replace(/\D/g, ""); const phoneOk = isValidPhone(`0${digits}`); const cnicOk = /^\d{5}-?\d{7}-?\d$/.test(f.cnic);
  const bad = { name: !f.name.trim(), phone: !phoneOk, cnic: kind !== "household" && !cnicOk, address: kind === "household" && !f.address.trim() };
  const submit = () => { setTouched(true); if (Object.values(bad).some(Boolean)) return; setStep("pending"); };

  if (step === "pending") return (
    <Page scroll={false} bottom={<><Button size="L" label={t("signup.callSupport")} disabled={!supportPhone} onPress={() => void Linking.openURL(`tel:${supportPhone}`)} /><Button kind="ghost" label={t("signup.haveAccount")} onPress={onBack} /></>}>
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: 12 }}>
        <View style={{ width: "100%", height: 180, borderRadius: 16, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center" }}><Icon name="clock" size={72} color={colors.accentStrong} /></View>
        <Text variant="h1" style={{ textAlign: "center" }}>{t("signup.pending")}</Text><Text variant="body" style={{ textAlign: "center" }}>{t("signup.pendingBody")}</Text>
        {(supportPhone || supportEmail) ? <Card style={{ width: "100%" }}><Text variant="caption" muted>{t("login.support")}</Text>{supportPhone ? <Ltr variant="h1" style={{ fontWeight: "700" }}>{supportPhone}</Ltr> : null}{supportEmail ? <Text variant="body">{supportEmail}</Text> : null}</Card> : null}
      </View></Page>);

  if (step === "role") {
    const opts: [Kind, IconName, MessageKey, MessageKey][] = [["business", "orders", "signup.business", "signup.businessSub"], ["household", "home", "signup.household", "signup.householdSub"], ["work", "cart", "signup.work", "signup.workSub"]];
    return (
      <Page header={<AppHeader title={t("signup.title")} subtitle={t("signup.who")} onBack={onBack} backLabel={t("common.back")} />} bottom={<Button size="L" label={t("signup.continue")} onPress={() => setStep("form")} />}>
        <View style={{ marginHorizontal: -16, gap: 12 }}>{opts.map(([k, icon, ti, su]) => (
          <Pressable key={k} accessibilityRole="radio" accessibilityState={{ selected: kind === k }} onPress={() => setKind(k)} style={{ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: colors.surface, paddingHorizontal: 16, minHeight: 64, borderStartWidth: 4, borderStartColor: kind === k ? colors.primary : "transparent" }}>
            <Icon name={icon} color={kind === k ? colors.primary : colors.textMuted} /><View style={{ flex: 1 }}><Text variant="bodyL" style={{ fontWeight: "500" }}>{t(ti)}</Text><Text variant="caption" muted>{t(su)}</Text></View></Pressable>))}</View>
      </Page>);
  }

  const title = kind === "business" ? t("signup.businessTitle") : kind === "household" ? t("signup.household") : t("signup.work");
  const types = [["hotel", "signup.hotel"], ["restaurant", "signup.restaurant"], ["juice", "signup.juice"], ["caterer", "signup.caterer"]] as const;
  return (
    <Page header={<AppHeader title={title} subtitle={t("signup.newAccount")} onBack={() => setStep("role")} backLabel={t("common.back")} />} bottom={<Button size="L" label={t("signup.submit")} onPress={submit} />}>
      <Input label={kind === "business" ? t("signup.bizName") : t("signup.fullName")} value={f.name} onChangeText={set("name")} error={touched && bad.name ? t("signup.required") : null} />
      {kind === "business" && <Input label={t("signup.owner")} placeholder={t("signup.fullName")} value={f.owner} onChangeText={set("owner")} />}
      <Text variant="body" style={{ fontWeight: "600" }}>{t("login.phoneLabel")}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 56, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1.5, borderColor: touched && bad.phone ? colors.danger : colors.borderStrong, backgroundColor: colors.surface }}>
        <Ltr variant="bodyL" muted>+92</Ltr><TextInput accessibilityLabel={t("login.phoneLabel")} keyboardType="number-pad" maxLength={10} value={digits} onChangeText={(v) => set("phone")(v.replace(/\D/g, "").slice(0, 10))} placeholder="300 1234567" placeholderTextColor={colors.textMuted} style={{ flex: 1, fontSize: 17, color: colors.text, textAlign: "left", writingDirection: "ltr" }} /></View>
      {touched && bad.phone && <Text variant="caption" color={colors.danger}>{t("login.error.phone")}</Text>}
      {kind !== "household" && <Input label={t("signup.cnic")} placeholder="00000-0000000-0" keyboardType="number-pad" value={f.cnic} onChangeText={set("cnic")} error={touched && bad.cnic ? t("signup.required") : null} />}
      {kind === "business" && <><Text variant="body" style={{ fontWeight: "600" }}>{t("signup.type")}</Text><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{types.map(([k, key]) => <Chip key={k} label={t(key)} selected={f.type === k} onPress={() => set("type")(k)} />)}</View></>}
      {kind === "work" && <View style={{ flexDirection: "row", gap: 8 }}><Chip label={t("role.driver" as MessageKey)} selected={f.job === "driver"} onPress={() => set("job")("driver")} /><Chip label={t("role.mandi" as MessageKey)} selected={f.job === "mandi"} onPress={() => set("job")("mandi")} /></View>}
      {kind !== "work" && <Input label={t("signup.address")} value={f.address} onChangeText={set("address")} error={touched && bad.address ? t("signup.required") : null} />}
      {kind === "business" && <View style={{ height: 140, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center", padding: 12 }}><Text variant="body" style={{ textAlign: "center" }}>{t("signup.pin")}</Text></View>}
    </Page>
  );
}
