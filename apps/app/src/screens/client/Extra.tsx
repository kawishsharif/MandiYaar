import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { backend, formatDeliveryDate, formatMoney, getCutoff, type CartLine, type MessageKey, type Product, type StandingOrder } from "@mandiyaar/shared";
import { cart, useProfile, useServerNow } from "../../data/services";
import { useAsync } from "../../hooks/useAsync";
import { usePhoto } from "../../hooks/usePhoto";
import { useI18n } from "../../i18n";
import { useTheme } from "../../theme";
import { CutoffBanner, PermissionDenied, useToast } from "../../ui/banners";
import { Icon } from "../../ui/Icon";
import { StateScreen } from "../../ui/StateScreen";
import { AppHeader, Page, PhotoTile, Pill } from "../../ui/layout";
import { Button, Card, Chip, ErrorState, QtyStepper, SkeletonList } from "../../ui/kit";
import { Text } from "../../ui/Text";
import type { ClientStack } from "../../navigation/types";
import { useName } from "./names";

type P<K extends keyof ClientStack> = NativeStackScreenProps<ClientStack, K>;
const DAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]; const DAYS_UR = ["اتوار", "پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ"]; const ORDER = [1, 2, 3, 4, 5, 6, 0];

// C14 Standing order edit (+ C14b saved toast).
export function StandingEditScreen({ route, navigation }: P<"StandingEdit">) {
  const { t, locale } = useI18n(); const { colors } = useTheme(); const toast = useToast(); const name = useName(); const now = useServerNow();
  const r = useAsync(() => backend.getStandingOrders()); const [o, setO] = useState<StandingOrder>(); const [busy, setBusy] = useState(false);
  useEffect(() => { if (r.data && !o) setO(r.data.find((x) => x.id === route.params.id) ?? r.data[0]); }, [r.data, o, route.params.id]);
  const names = locale === "ur" ? DAYS_UR : DAYS_EN;
  const next = o?.days.length ? (() => { const d = new Date(now); for (let i = 1; i <= 7; i++) { d.setDate(d.getDate() + 1); if (o.days.includes(d.getDay())) return d; } return d; })() : null;
  const save = async () => { if (!o) return; setBusy(true); try { await backend.saveStandingOrder(o); toast(t("x.saved"), { kind: "success" }); navigation.goBack(); } catch { toast(t("state.error"), { kind: "error" }); } finally { setBusy(false); } };
  return (
    <Page header={<AppHeader title={t("x.editStanding")} subtitle={next ? t("x.nextOrder", { date: formatDeliveryDate(next, locale) }) : undefined} onBack={() => navigation.goBack()} backLabel={t("common.back")} />}
      bottom={<Button size="L" label={t("x.save")} loading={busy} disabled={!o || o.days.length === 0 || o.lines.length === 0} onPress={save} />}>
      {!o ? (r.error ? <ErrorState onRetry={r.reload} /> : <SkeletonList n={3} />) : <>
        <Text variant="h2">{t("x.days")}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{ORDER.map((d) => <Chip key={d} label={names[d]} selected={o.days.includes(d)} onPress={() => setO({ ...o, days: o.days.includes(d) ? o.days.filter((x) => x !== d) : [...o.days, d] })} />)}</View>
        {o.lines.map((l) => <Card key={l.productId + l.unit} style={{ gap: 8 }}><Text variant="bodyL" style={{ fontWeight: "600" }}>{name({ id: l.productId } as never)} ({t(`unit.${l.unit}` as MessageKey)})</Text>
          <QtyStepper size="L" value={l.qty} step={1} min={1} a11yLabel={name({ id: l.productId } as never)} onChange={(v) => setO({ ...o, lines: o.lines.map((x) => (x === l ? { ...x, qty: v } : x)) })} /></Card>)}
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}><Icon name="clock" color={colors.textMuted} /><View style={{ flex: 1 }}><Text variant="bodyL" style={{ fontWeight: "600" }}>{t("x.autoTime")}</Text><Text variant="caption" muted>{t("x.beforeCutoff")}</Text></View><Text variant="h2" style={{ fontWeight: "700" }}>{locale === "ur" ? "رات 9:00" : "9:00 pm"}</Text></Card></>}
    </Page>
  );
}

// C15 Report a problem (+ C15b submitted).
const REASONS = ["rotten", "short", "wrong", "missing"] as const;
export function ReportScreen({ route, navigation }: P<"Report">) {
  const { t, locale } = useI18n(); const { colors } = useTheme(); const toast = useToast(); const name = useName(); const photo = usePhoto();
  const r = useAsync(() => backend.getOrder(route.params.id)); const [reason, setReason] = useState<(typeof REASONS)[number]>("rotten"); const [note, setNote] = useState(""); const [busy, setBusy] = useState(false); const [done, setDone] = useState(false);
  const line = r.data?.lines[0];
  const out = route.params.outcome; const left = r.data?.deliveredAt ? new Date(r.data.deliveredAt).getTime() + 3 * 36e5 - Date.now() : 1;
  const home = () => navigation.replace("OrderDetail", { id: route.params.id });
  if (done) return <StateScreen header={t("x.st.complaint")} tone="primary" heading={t("x.st.cSent.title")} body={t("x.st.cSent.body")} primary={{ label: t("x.st.backOrder"), onPress: home }} onBack={home} />;
  if (out === "approved") return <StateScreen header={t("x.st.complaint")} tone="primary" heading={t("x.st.cOk.title", { amount: formatMoney(route.params.amount ?? 0, locale) })} body={t("x.st.cOk.body")} primary={{ label: t("x.st.viewKhata"), onPress: () => navigation.navigate("Tabs") }} onBack={home} />;
  if (out === "rejected") return <StateScreen header={t("x.st.complaint")} tone="danger" heading={t("x.st.cNo.title")} body={t("x.st.cNo.body", { reason: route.params.reason ?? "" })} primary={{ label: t("x.st.backOrder"), onPress: home }} onBack={home} />;
  if (r.data && left <= 0) return <StateScreen header={t("x.st.complaint")} tone="warning" heading={t("x.st.cLate.title")} body={t("x.st.cLate.body")} primary={{ label: t("x.st.backOrder"), onPress: home }} onBack={home} />;
  const submit = async () => { setBusy(true); try { await new Promise((ok) => setTimeout(ok, 400)); setDone(true); } catch { toast(t("state.error"), { kind: "error" }); } finally { setBusy(false); } };
  return (
    <Page header={<AppHeader title={t("x.rep.title")} subtitle={t("x.rep.window")} onBack={() => navigation.goBack()} backLabel={t("common.back")} />}
      bottom={<Button size="L" label={t("x.rep.submit")} loading={busy} disabled={!line} onPress={submit} />}>
      {!line ? (r.error ? <ErrorState onRetry={r.reload} /> : <SkeletonList n={2} />) : <>
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}><PhotoTile size={48} /><Icon name="checkCircle" color={colors.textMuted} />
          <View style={{ flex: 1 }}><Text variant="bodyL" style={{ fontWeight: "600" }}>{name({ id: line.productId } as never)}</Text><Text variant="caption" muted>{line.qty} {t(`unit.${line.unit}` as MessageKey)}</Text></View><Text variant="h2" style={{ fontWeight: "700" }}>{t("x.rep.selected")}</Text></Card>
        <Text variant="h2">{t("x.rep.reason")}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{REASONS.map((k) => <Chip key={k} label={t(`x.rep.${k}` as MessageKey)} selected={reason === k} onPress={() => setReason(k)} />)}</View>
        <Text variant="caption">{t("x.rep.photo")}</Text>
        {photo.denied ? <PermissionDenied /> : <Pressable accessibilityRole="button" accessibilityLabel={t("x.rep.tap")} onPress={() => void photo.take()} style={{ alignSelf: "center", width: 200, height: 140, borderWidth: 2, borderStyle: "dashed", borderColor: colors.border, borderRadius: 16, alignItems: "center", justifyContent: "center", gap: 8, overflow: "hidden" }}>
          {photo.uri ? <PhotoTile uri={photo.uri} size="fill" /> : <><Icon name="camera" color={colors.textMuted} /><Text variant="caption">{t("x.rep.tap")}</Text></>}</Pressable>}
        <Text variant="caption">{t("x.rep.note")}</Text>
        <TextInput accessibilityLabel={t("x.rep.note")} placeholder={t("x.rep.optional")} placeholderTextColor={colors.textMuted} value={note} onChangeText={setNote} style={{ minHeight: 48, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 10, paddingHorizontal: 12, color: colors.text, backgroundColor: colors.surface }} /></>}
    </Page>
  );
}

// C21 Order by voice. The transcript is a labelled SAMPLE until a speech service is connected; the user always confirms (C21b-h).
type Stage = "start" | "recording" | "making" | "draft" | "failed";
export function VoiceScreen({ navigation }: P<"Voice">) {
  const { t, locale } = useI18n(); const { colors } = useTheme(); const name = useName(); const now = useServerNow(); const { profile } = useProfile(); const cutoff = getCutoff(now);
  const [stage, setStage] = useState<Stage>("start"); const [secs, setSecs] = useState(0); const [draft, setDraft] = useState<CartLine[]>([]); const [typed, setTyped] = useState(""); const [prods, setProds] = useState<Product[]>([]);
  useEffect(() => { void backend.getProducts().then(setProds); }, []);
  useEffect(() => { if (stage !== "recording") return; const id = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(id); }, [stage]);
  const price = (id: string, unit: string) => prods.find((p) => p.id === id)?.units.find((u) => u.code === unit)?.prices[profile?.tier ?? "household"] ?? 0;
  const stop = () => { setStage("making"); setTimeout(() => { const d: CartLine[] = [{ productId: "tomato", unit: "kg", qty: 20, priceAtAdd: price("tomato", "kg") }, { productId: "banana", unit: "dozen", qty: 2, priceAtAdd: price("banana", "dozen") }]; setDraft(d.filter((l) => prods.some((p) => p.id === l.productId))); setStage("draft"); }, 1200); };
  const total = draft.reduce((a, l) => a + l.qty * l.priceAtAdd, 0); const closed = cutoff.state === "closed";
  const delivery = new Date(now); delivery.setDate(delivery.getDate() + 1);
  const mic = (big = false) => <Pressable accessibilityRole="button" accessibilityLabel={stage === "recording" ? t("x.v.stop") : t("voice.open")} onPress={() => { if (stage === "recording") stop(); else { setSecs(0); setStage("recording"); } }}
    style={{ width: big ? 96 : 48, height: big ? 96 : 48, borderRadius: 48, backgroundColor: stage === "recording" ? colors.danger : colors.primary, alignItems: "center", justifyContent: "center" }}><Icon name="mic" size={big ? 44 : 24} color="#fff" /></Pressable>;
  const typeBar = <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><TextInput accessibilityLabel={t("x.v.type")} placeholder={t("x.v.type")} placeholderTextColor={colors.textMuted} value={typed} onChangeText={setTyped} onSubmitEditing={() => { if (typed.trim()) { setStage("failed"); setTyped(""); } }} style={{ flex: 1, minHeight: 48, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 10, paddingHorizontal: 12, color: colors.text, backgroundColor: colors.surface }} />{mic()}</View>;
  return (
    <Page header={<AppHeader title={t("x.v.title")} onBack={() => navigation.goBack()} backLabel={t("common.back")} />} bottom={typeBar}>
      {closed && <CutoffBanner />}
      {stage === "start" && <View style={{ alignItems: "center", gap: 16, paddingTop: 48 }}>{mic(true)}<Text variant="bodyL" style={{ textAlign: "center" }}>{t("x.v.start")}</Text><Text variant="caption" muted style={{ textAlign: "center" }}>{t("x.v.demo")}</Text></View>}
      {stage === "recording" && <View style={{ alignItems: "center", gap: 16, paddingTop: 48 }}>{mic(true)}<Text variant="h2">{t("x.v.rec")} 0:{String(secs).padStart(2, "0")}</Text><Text variant="body" muted>{t("x.v.stop")}</Text></View>}
      {stage === "making" && <View style={{ gap: 12 }}><Card><Text variant="body">{t("x.v.sample")}</Text></Card><SkeletonList n={2} /><Text variant="body" muted style={{ textAlign: "center" }}>{t("x.v.making")}</Text></View>}
      {stage === "failed" && <View style={{ alignItems: "center", gap: 12, paddingTop: 32 }}><Icon name="alert" size={48} color={colors.warningStrong} /><Text variant="h2" style={{ textAlign: "center" }}>{t("x.v.failed")}</Text><Button label={t("x.v.again")} onPress={() => setStage("start")} /></View>}
      {stage === "draft" && <>
        <Card tone="accent" style={{ gap: 4 }}><Text variant="body" style={{ fontWeight: "600" }}>▶ 0:{String(Math.max(secs, 7)).padStart(2, "0")}</Text><Text variant="caption">{t("x.v.sample")}</Text></Card>
        <Card style={{ gap: 12 }}><Text variant="h1">{t("x.v.check")}</Text><Text variant="caption" muted>{t("x.v.delivery", { date: formatDeliveryDate(delivery, locale) })}</Text>
          {draft.map((l) => <View key={l.productId} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><PhotoTile size={44} /><View style={{ flex: 1 }}><Text variant="body" style={{ fontWeight: "600" }}>{name({ id: l.productId } as never)}</Text><Text variant="caption" muted>{formatMoney(Math.round(l.qty * l.priceAtAdd), locale)}</Text></View>
            <QtyStepper value={l.qty} step={1} min={1} a11yLabel={name({ id: l.productId } as never)} onChange={(v) => setDraft(draft.map((x) => (x === l ? { ...x, qty: v } : x)))} /></View>)}
          <Pill icon="alert" tone="warning" text={t("x.v.notFound", { name: t("x.v.notFoundName") })} />
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text variant="bodyL">{t("cart.total")}</Text><Text variant="numberXL">{formatMoney(Math.round(total), locale)}</Text></View>
          {closed && <Text variant="body" color={colors.danger}>{t("x.v.late")}</Text>}
          <Button size="L" label={t("x.v.confirm")} disabled={closed || draft.length === 0} onPress={() => { draft.forEach((l) => cart.set(l)); navigation.replace("Cart"); }} />
          <Button kind="secondary" label={t("x.v.cart")} onPress={() => { draft.forEach((l) => cart.set(l)); navigation.replace("Cart"); }} /></Card>
        <Text variant="caption" muted>{t("x.v.demo")}</Text></>}
    </Page>
  );
}

// C22 Awaiting payment (household orders are confirmed after the screenshot is verified).
export function AwaitingPaymentScreen({ route, navigation }: P<"AwaitingPayment">) {
  const { t } = useI18n(); const { colors } = useTheme();
  return (
    <Page header={<AppHeader title={t("order.detail", { id: route.params.id })} subtitle={t("x.pay.sub")} onBack={() => navigation.goBack()} backLabel={t("common.back")} />}
      bottom={<Button size="L" label={t("x.pay.upload")} onPress={() => navigation.navigate("Pay")} />}>
      <View style={{ height: 180, borderRadius: 16, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}><Icon name="clock" size={72} color={colors.primary} /></View>
      <View style={{ alignItems: "center", gap: 12 }}><Pill icon="clock" tone="warning" text={t("x.pay.pending")} /><Text variant="h1" style={{ textAlign: "center" }}>{t("x.pay.title")}</Text><Text variant="body" style={{ textAlign: "center" }}>{t("x.pay.body")}</Text></View>
    </Page>
  );
}
