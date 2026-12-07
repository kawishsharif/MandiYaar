import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useState } from "react";
import { Image, Pressable, TextInput, View } from "react-native";
import { backend, canEdit, formatDeliveryDate, formatMoney, getCutoff, type MessageKey } from "@mandiyaar/shared";
import { useAsync } from "../../hooks/useAsync";
import { usePhoto } from "../../hooks/usePhoto";
import { useProfile, useServerNow } from "../../data/services";
import { useI18n } from "../../i18n";
import { BalanceCard, PermissionDenied, useToast } from "../../ui/banners";
import { StateScreen } from "../../ui/StateScreen";
import { Icon, type IconName } from "../../ui/Icon";
import { AppHeader, Page, PhotoTile } from "../../ui/layout";
import { useTheme } from "../../theme";
import { Button, Card, Chip, EmptyState, ErrorState, Input, Screen, SkeletonList, StatusPill } from "../../ui/kit";
import { Text } from "../../ui/Text";
import type { ClientStack } from "../../navigation/types";
import { useName } from "./names";
import { cart } from "../../data/services";

type P<K extends keyof ClientStack> = NativeStackScreenProps<ClientStack, K>;
const LastUpdated = ({ at, offline }: { at: Date | null; offline: boolean }) => { const { t, locale } = useI18n(); return offline && at ? <Text variant="caption" muted>{t("state.offline")} · {t("state.updated", { time: at.toLocaleTimeString(locale === "ur" ? "ur-PK-u-nu-latn" : "en-GB", { hour: "2-digit", minute: "2-digit" }) })}</Text> : null; };

const Row = ({ icon, title, sub, right, rightColor, onPress, below }: { icon: IconName; title: string; sub?: string; right?: string; rightColor?: string; onPress?: () => void; below?: React.ReactNode }) => {
  const { colors } = useTheme();
  return <View style={{ backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border }}>
    <Pressable accessibilityRole={onPress ? "button" : undefined} onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, minHeight: 64, paddingVertical: 10 }}>
      <Icon name={icon} color={colors.textMuted} />
      <View style={{ flex: 1 }}><Text variant="bodyL" style={{ fontWeight: "500" }}>{title}</Text>{sub ? <Text variant="caption" muted>{sub}</Text> : null}</View>
      {right ? <Text variant="h2" color={rightColor} style={{ fontWeight: "700" }}>{right}</Text> : null}
    </Pressable>{below}</View>;
};
const bell = (nav: { getParent: () => any }) => () => nav.getParent()?.navigate("Notifications"); // eslint-disable-line @typescript-eslint/no-explicit-any

// C11 Orders (+ C11b empty): Upcoming / Past chips, row per order with status pill below.
export function OrdersScreen({ navigation }: P<"Tabs">) {
  const { t, locale } = useI18n(); const r = useAsync(() => backend.getOrders()); const [past, setPast] = useState(false);
  const list = (r.data ?? []).filter((o) => (o.status === "delivered" || o.status === "cancelled") === past);
  return (
    <Page header={<AppHeader title={t("orders.title")} />} scroll>
      <View style={{ flexDirection: "row", gap: 8 }}><Chip label={t("orders.upcoming")} selected={!past} onPress={() => setPast(false)} /><Chip label={t("orders.past")} selected={past} onPress={() => setPast(true)} /></View>
      <LastUpdated at={r.updatedAt} offline={r.error === "offline"} />
      {r.loading && !r.data ? <SkeletonList /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> :
        !list.length ? <EmptyState title={t("orders.empty")} action={past ? undefined : t("orders.emptyAction")} onAction={() => (navigation as any).navigate("catalog")} /> :
        <View style={{ marginHorizontal: -16 }}>{list.map((o) => (
          <Row key={o.id} icon="orders" title={t("order.detail", { id: o.id })} sub={formatDeliveryDate(new Date(o.deliveryDate), locale)} right={formatMoney(o.total, locale)}
            onPress={() => navigation.getParent<any>()?.navigate("OrderDetail", { id: o.id })} // eslint-disable-line @typescript-eslint/no-explicit-any
            below={<View style={{ alignItems: "center", paddingBottom: 8 }}><StatusPill status={o.status} /></View>} />))}</View>}
    </Page>
  );
}

// C12 Order detail (b before cutoff, c cancel confirm, d locked after cutoff)
export function OrderDetailScreen({ route, navigation }: P<"OrderDetail">) {
  const { t, locale } = useI18n(); const name = useName(); const toast = useToast(); const { colors } = useTheme(); const cutoff = getCutoff(useServerNow());
  const r = useAsync(() => backend.getOrder(route.params.id)); const [confirm, setConfirm] = useState(false); const [busy, setBusy] = useState(false);
  const o = r.data; const back = () => navigation.goBack();
  if (!o) return <Page header={<AppHeader title={t("order.detail", { id: route.params.id })} onBack={back} backLabel={t("common.back")} />}>{r.error ? <ErrorState onRetry={r.reload} /> : <SkeletonList n={3} />}</Page>;
  const editable = canEdit(o, cutoff.state);
  const cancel = async () => { setBusy(true); try { await backend.cancelOrder(o.id); toast(t("order.cancelled"), { kind: "success" }); navigation.goBack(); } catch { toast(t("state.error"), { kind: "error" }); } finally { setBusy(false); setConfirm(false); } };
  const steps = (["placed", "confirmed", "outForDelivery", "delivered"] as const); const at = steps.indexOf(o.status as (typeof steps)[number]);
  return (
    <Page header={<AppHeader title={t("order.detail", { id: o.id })} subtitle={formatDeliveryDate(new Date(o.deliveryDate), locale)} onBack={back} backLabel={t("common.back")} />}
      bottom={o.status === "delivered" ? <><Button size="L" label={t("order.reorder")} onPress={() => { o.lines.forEach((l) => cart.set({ productId: l.productId, unit: l.unit, qty: l.qty, priceAtAdd: l.lockedPrice })); navigation.navigate("Cart"); }} /><Button kind="secondary" label={t("order.report")} onPress={() => navigation.navigate("Report", { id: o.id })} /></>
        : o.status === "placed" ? (editable ? (confirm ? <><Text variant="h2">{t("order.cancelConfirm")}</Text><Button kind="destructive" label={t("order.cancelYes")} loading={busy} onPress={cancel} /><Button kind="secondary" label={t("order.cancelNo")} onPress={() => setConfirm(false)} /></>
          : <Button kind="secondary" label={t("order.cancel")} onPress={() => setConfirm(true)} />) : <Text variant="body" muted>{t("order.editLocked")}</Text>) : undefined}>
      {o.status !== "cancelled" && <Card style={{ gap: 14 }}>{steps.map((st, i) => <View key={st} style={{ flexDirection: "row", gap: 12, alignItems: "center", opacity: i <= at ? 1 : 0.45 }}>
        <Icon name="checkCircle" color={i <= at ? colors.primary : colors.textMuted} /><Text variant="bodyL">{t(`status.${st}` as MessageKey)}</Text></View>)}</Card>}
      {o.status === "cancelled" && <StatusPill status="cancelled" />}
      {o.lines.map((l) => <Card key={l.productId + l.unit} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}><PhotoTile size={48} />
        <View style={{ flex: 1 }}><Text variant="bodyL" style={{ fontWeight: "600" }}>{name({ id: l.productId } as never)}</Text>
          <Text variant="caption" muted>{o.status === "delivered" ? t("order.deliveredOf", { got: l.qty, want: l.qty, unit: t(`unit.${l.unit}` as MessageKey) }) : `${l.qty} ${t(`unit.${l.unit}` as MessageKey)} · ${formatMoney(l.lockedPrice, locale)} · ${t("p.locked")}`}</Text></View>
        <Text variant="h2" style={{ fontWeight: "700" }}>{formatMoney(Math.round(l.qty * l.lockedPrice), locale)}</Text></Card>)}
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text variant="bodyL">{t("cart.total")}</Text><Text variant="numberXL">{formatMoney(o.total, locale)}</Text></View>
      {o.status === "delivered" && <Row icon="orders" title={t("order.bill")} sub={t("order.billTap")} />}
    </Page>
  );
}

// C16 Khata (+ C16b empty)
export function KhataScreen({ navigation }: P<"Tabs">) {
  const { t, locale } = useI18n(); const { profile } = useProfile(); const r = useAsync(() => backend.getKhata()); const { colors } = useTheme();
  const months = [0, 1, 2].map((i) => { const d = new Date(); d.setMonth(d.getMonth() - i); return d.toLocaleDateString(locale === "ur" ? "ur-PK-u-nu-latn" : "en-GB", { month: "short" }); }); const [m, setM] = useState(0);
  const due = r.data?.dueAt ? formatDeliveryDate(new Date(r.data.dueAt), locale) : "";
  return (
    <Page header={<AppHeader title={t("khata.title")} subtitle={due ? t("khata.sub", { date: due }) : undefined} onBell={bell(navigation)} />}
      bottom={<Button size="L" label={t("khata.pay")} onPress={() => navigation.getParent<any>()?.navigate("Pay")} />}> {/* eslint-disable-line @typescript-eslint/no-explicit-any */}
      <LastUpdated at={r.updatedAt} offline={r.error === "offline"} />
      {r.loading && !r.data ? <SkeletonList /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> : r.data && <>
        <BalanceCard balance={r.data.balance} limit={profile?.creditLimit ?? r.data.creditLimit} />
        <View style={{ flexDirection: "row", gap: 8 }}>{months.map((x, i) => <Chip key={x} label={x} selected={m === i} onPress={() => setM(i)} />)}</View>
        {r.data.entries.length === 0 ? <EmptyState title={t("khata.empty")} /> : <View style={{ marginHorizontal: -16 }}>{r.data.entries.map((e) => (
          <Row key={e.id} icon={e.kind === "order" ? "orders" : "cash"} title={t(`khata.entry.${e.kind}` as MessageKey, { ref: e.ref })} sub={formatDeliveryDate(new Date(e.at), locale)}
            right={formatMoney(e.amount, locale)} rightColor={e.kind === "credit" ? colors.primary : undefined} />))}</View>}</>}
    </Page>
  );
}

// C17 Pay (b rejected, c upload failed, d submitted). Failed upload keeps the photo and offers Retry.
export function PayScreen({ navigation }: P<"Pay">) {
  const { t, locale } = useI18n(); const photo = usePhoto(); const [amount, setAmount] = useState(""); const [tid, setTid] = useState(""); const toast = useToast(); const { colors } = useTheme();
  const [touched, setTouched] = useState(false); const [busy, setBusy] = useState(false); const [failed, setFailed] = useState(false); const [done, setDone] = useState(false); const [dismissed, setDismissed] = useState(false);
  const payments = useAsync(() => backend.getPayments()); const khata = useAsync(() => backend.getKhata()); const amt = Number(amount); const back = () => navigation.goBack();
  const copy = (v: string) => { try { void (globalThis as any).navigator?.clipboard?.writeText(v); } catch { /* clipboard unavailable */ } toast(t("pay.copy")); }; // eslint-disable-line @typescript-eslint/no-explicit-any
  const submit = async () => {
    setTouched(true); if (!amt || !photo.uri) return;
    setBusy(true); setFailed(false);
    try { await backend.submitPayment({ amount: amt, method: "easypaisa", screenshotUri: photo.uri }); setDone(true); } catch { setFailed(true); } finally { setBusy(false); }
  };
  const back2 = () => navigation.navigate("Tabs");
  if (done) return <StateScreen header={t("pay.title")} tone="primary" heading={t("x.st.paySub.title")} body={t("x.st.paySub.body", { amount: formatMoney(amt, locale) })} primary={{ label: t("x.st.viewKhata"), onPress: back2 }} />;
  if (failed) return <StateScreen header={t("pay.title")} tone="danger" heading={t("x.st.upFail.title")} body={t("x.st.upFail.body")} primary={{ label: t("x.st.upRetry"), onPress: () => void submit() }} secondary={{ label: t("common.back"), onPress: () => setFailed(false) }} onBack={() => setFailed(false)} />;
  const rej = !dismissed ? payments.data?.filter((p) => p.status === "rejected").slice(-1)[0] : undefined;
  if (rej) return <StateScreen header={t("pay.title")} tone="danger" heading={t("x.st.payRej.title")} body={t("x.st.payRej.body", { reason: rej.reason ?? "", balance: formatMoney(khata.data?.balance ?? 0, locale) })} primary={{ label: t("x.st.submitAgain"), onPress: () => setDismissed(true) }} onBack={back} />;
  return (
    <Page header={<AppHeader title={t("pay.title")} subtitle={khata.data ? t("pay.balance", { amount: formatMoney(khata.data.balance, locale) }) : undefined} onBack={back} backLabel={t("common.back")} />}
      bottom={<Button size="L" label={failed ? t("common.retry") : t("pay.submit")} loading={busy} onPress={submit} />}>
      <View style={{ marginHorizontal: -16 }}>
        <Row icon="copy" title="Easypaisa 0300 1234567" sub={`MandiYaar · ${t("pay.copy")}`} onPress={() => copy("03001234567")} />
        <View style={{ height: 12 }} />
        <Row icon="copy" title={t("pay.bank")} sub="IBAN PK00 XXXX 0000 0000" onPress={() => copy("PK00XXXX00000000")} /></View>
      <Input label={t("pay.amountPaid")} keyboardType="number-pad" value={amount} onChangeText={(v) => setAmount(v.replace(/\D/g, ""))} error={touched && !amt ? t("pay.error.amount") : null} />
      <Input label={t("pay.tid")} value={tid} onChangeText={setTid} />
      {photo.denied && <PermissionDenied />}
      <Text variant="body" style={{ fontWeight: "600" }}>{t("pay.shot")}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={t("pay.addPhoto")} onPress={() => void photo.pick()} style={{ height: 160, borderRadius: 12, borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.borderStrong, alignItems: "center", justifyContent: "center", gap: 8, overflow: "hidden" }}>
        {photo.uri ? <Image source={{ uri: photo.uri }} style={{ width: "100%", height: "100%" }} resizeMode="contain" /> : <><Icon name="camera" color={colors.textMuted} /><Text variant="body">{t("pay.addPhoto")}</Text></>}</Pressable>
      {touched && !photo.uri && <Text variant="caption" color={colors.danger}>{t("pay.error.screenshot")}</Text>}
    </Page>
  );
}

// C19 Notifications (+ C19b empty). Grouped Today / Earlier. Taps deep-link to order / payment.
export function NotificationsScreen({ navigation }: P<"Notifications">) {
  const { t } = useI18n(); const r = useAsync(() => backend.getNotifications()); const { colors } = useTheme();
  const today = new Date().toDateString(); const groups = [[t("notif.today"), (r.data ?? []).filter((n) => new Date(n.at).toDateString() === today)], [t("notif.earlier"), (r.data ?? []).filter((n) => new Date(n.at).toDateString() !== today)]] as const;
  return (
    <Page header={<AppHeader title={t("notif.title")} onBack={() => navigation.goBack()} backLabel={t("common.back")} />}>
      {r.loading && !r.data ? <SkeletonList n={3} /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> : !r.data?.length ? <EmptyState title={t("notif.empty")} /> :
        groups.filter(([, l]) => l.length).map(([h, l]) => <View key={h} style={{ gap: 8 }}><Text variant="h2" accessibilityRole="header">{h}</Text>
          <View style={{ marginHorizontal: -16 }}>{l.map((n) => <Row key={n.id} icon={n.target.kind === "payment" ? "cash" : n.target.kind === "order" ? "checkCircle" : "clock"} title={n.title.startsWith("notif.m.") ? t(n.title as MessageKey) : n.title}
            onPress={() => (n.target.kind === "order" ? navigation.navigate("OrderDetail", { id: n.target.id }) : navigation.navigate("Pay"))} />)}</View></View>)}
    </Page>
  );
}
