import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useState } from "react";
import { Image, Pressable, View } from "react-native";
import { backend, canEdit, formatDeliveryDate, formatMoney, getCutoff, type MessageKey } from "@mandiyaar/shared";
import { useAsync } from "../../hooks/useAsync";
import { usePhoto } from "../../hooks/usePhoto";
import { useProfile, useServerNow } from "../../data/services";
import { useI18n } from "../../i18n";
import { BalanceCard, PermissionDenied, useToast } from "../../ui/banners";
import { Button, Card, Chip, EmptyState, ErrorState, Input, Screen, SkeletonList, StatusPill } from "../../ui/kit";
import { Text } from "../../ui/Text";
import type { ClientStack } from "../../navigation/types";
import { useName } from "./names";

type P<K extends keyof ClientStack> = NativeStackScreenProps<ClientStack, K>;
const LastUpdated = ({ at, offline }: { at: Date | null; offline: boolean }) => { const { t, locale } = useI18n(); return offline && at ? <Text variant="caption" muted>{t("state.offline")} · {t("state.updated", { time: at.toLocaleTimeString(locale === "ur" ? "ur-PK-u-nu-latn" : "en-GB", { hour: "2-digit", minute: "2-digit" }) })}</Text> : null; };

// C11 Orders (+ C11b empty)
export function OrdersScreen({ navigation }: P<"Tabs">) {
  const { t, locale } = useI18n(); const r = useAsync(() => backend.getOrders());
  return (
    <Screen title={t("orders.title")}>
      <LastUpdated at={r.updatedAt} offline={r.error === "offline"} />
      {r.loading && !r.data ? <SkeletonList /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> :
        !r.data?.length ? <EmptyState title={t("orders.empty")} action={t("orders.emptyAction")} onAction={() => navigation.navigate("Tabs")} /> :
        r.data.map((o) => (
          <Pressable key={o.id} accessibilityRole="button" onPress={() => navigation.getParent<any>()?.navigate("OrderDetail", { id: o.id })}> {/* eslint-disable-line @typescript-eslint/no-explicit-any */}
            <Card><View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text variant="bodyL" style={{ fontWeight: "600" }}>{o.id}</Text><StatusPill status={o.status} /></View>
              <Text variant="caption" muted>{formatDeliveryDate(new Date(o.deliveryDate), locale)} · {formatMoney(o.total, locale)}</Text></Card>
          </Pressable>))}
    </Screen>
  );
}

// C12 Order detail (b before cutoff, c cancel confirm, d locked after cutoff)
export function OrderDetailScreen({ route, navigation }: P<"OrderDetail">) {
  const { t, locale } = useI18n(); const name = useName(); const toast = useToast(); const cutoff = getCutoff(useServerNow());
  const r = useAsync(() => backend.getOrder(route.params.id)); const [confirm, setConfirm] = useState(false); const [busy, setBusy] = useState(false);
  const o = r.data;
  if (!o) return <Screen>{r.error ? <ErrorState onRetry={r.reload} /> : <SkeletonList n={3} />}</Screen>;
  const editable = canEdit(o, cutoff.state);
  const cancel = async () => { setBusy(true); try { await backend.cancelOrder(o.id); toast(t("order.cancelled"), { kind: "success" }); navigation.goBack(); } catch { toast(t("state.error"), { kind: "error" }); } finally { setBusy(false); setConfirm(false); } };
  return (
    <Screen title={t("order.detail", { id: o.id })}>
      <StatusPill status={o.status} />
      {o.lines.map((l) => <Card key={l.productId + l.unit}><Text variant="bodyL">{name({ id: l.productId } as never)}</Text>
        <Text variant="caption" muted>{l.qty} {t(`unit.${l.unit}` as MessageKey)} · {formatMoney(l.lockedPrice, locale)} · {t("p.locked")}</Text></Card>)}
      <Text variant="h2">{formatMoney(o.total, locale)}</Text>
      {o.status === "placed" && (editable
        ? confirm ? <Card tone="danger"><Text variant="h2">{t("order.cancelConfirm")}</Text><Button kind="destructive" label={t("order.cancelYes")} loading={busy} onPress={cancel} /><Button kind="ghost" label={t("order.cancelNo")} onPress={() => setConfirm(false)} /></Card>
          : <Button kind="secondary" label={t("order.cancel")} onPress={() => setConfirm(true)} />
        : <Text variant="body" muted>{t("order.editLocked")}</Text>)}
    </Screen>
  );
}

// C16 Khata (+ C16b empty)
export function KhataScreen({ navigation }: P<"Tabs">) {
  const { t, locale } = useI18n(); const { profile } = useProfile(); const r = useAsync(() => backend.getKhata());
  return (
    <Screen title={t("khata.title")}>
      <LastUpdated at={r.updatedAt} offline={r.error === "offline"} />
      {r.loading && !r.data ? <SkeletonList /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> : r.data && <>
        <BalanceCard balance={r.data.balance} limit={profile?.creditLimit ?? r.data.creditLimit} />
        <Button label={t("khata.pay")} onPress={() => navigation.getParent<any>()?.navigate("Pay")} /> {/* eslint-disable-line @typescript-eslint/no-explicit-any */}
        {r.data.entries.length === 0 ? <EmptyState title={t("khata.empty")} /> : r.data.entries.map((e) => (
          <Card key={e.id} style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text variant="body">{t(`khata.entry.${e.kind}` as MessageKey, { ref: e.ref })}</Text>
            <Text variant="body" style={{ fontWeight: "600" }}>{e.kind === "order" ? "" : "−"}{formatMoney(e.amount, locale)}</Text></Card>))}</>}
    </Screen>
  );
}

// C17 Pay (b rejected, c upload failed, d submitted). Failed upload keeps the photo and offers Retry.
export function PayScreen({ navigation }: P<"Pay">) {
  const { t, locale } = useI18n(); const photo = usePhoto(); const [amount, setAmount] = useState(""); const [method, setMethod] = useState<"easypaisa" | "bank">("easypaisa");
  const [touched, setTouched] = useState(false); const [busy, setBusy] = useState(false); const [failed, setFailed] = useState(false); const [done, setDone] = useState(false);
  const payments = useAsync(() => backend.getPayments()); const amt = Number(amount);
  const submit = async () => {
    setTouched(true); if (!amt || !photo.uri) return;
    setBusy(true); setFailed(false);
    try { await backend.submitPayment({ amount: amt, method, screenshotUri: photo.uri }); setDone(true); } catch { setFailed(true); } finally { setBusy(false); }
  };
  if (done) return <Screen><View style={{ alignItems: "center", gap: 16, paddingTop: 48 }}><Text variant="display" style={{ textAlign: "center" }}>{t("pay.submitted.title")}</Text>
    <Text variant="bodyL" muted style={{ textAlign: "center" }}>{t("pay.submitted.body")}</Text><Button label={t("order.placed.home")} onPress={() => navigation.popToTop()} /></View></Screen>;
  return (
    <Screen title={t("pay.title")}>
      <View style={{ flexDirection: "row", gap: 8 }}><Chip label={t("pay.easypaisa")} selected={method === "easypaisa"} onPress={() => setMethod("easypaisa")} /><Chip label={t("pay.bank")} selected={method === "bank"} onPress={() => setMethod("bank")} /></View>
      <Input label={t("pay.amount")} keyboardType="number-pad" value={amount} onChangeText={(v) => setAmount(v.replace(/\D/g, ""))} error={touched && !amt ? t("pay.error.amount") : null} />
      {photo.denied && <PermissionDenied />}
      {photo.uri ? <Image accessibilityLabel={t("pay.screenshot")} source={{ uri: photo.uri }} style={{ height: 200, borderRadius: 12 }} resizeMode="contain" /> : null}
      <Button kind="secondary" label={t("pay.screenshot")} onPress={() => void photo.pick()} />
      {touched && !photo.uri && <Text variant="caption" color="#C62828">{t("pay.error.screenshot")}</Text>}
      {failed && <Card tone="danger"><Text variant="body">{t("pay.failed")}</Text></Card>}
      <Button size="L" label={failed ? t("common.retry") : t("pay.submit")} loading={busy} onPress={submit} />
      {payments.data?.map((p) => <Card key={p.id}><View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text variant="body">{formatMoney(p.amount, locale)}</Text><StatusPill status={p.status} /></View>
        {p.status === "rejected" && <Text variant="caption" muted>{t("pay.rejected", { reason: p.reason ?? "" })}</Text>}</Card>)}
    </Screen>
  );
}

// C19 Notifications (+ C19b empty). Taps deep-link to order / payment / run.
export function NotificationsScreen({ navigation }: P<"Notifications">) {
  const { t } = useI18n(); const r = useAsync(() => backend.getNotifications());
  return (
    <Screen title={t("notif.title")}>
      {r.loading && !r.data ? <SkeletonList n={3} /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> : !r.data?.length ? <EmptyState title={t("notif.empty")} /> :
        r.data.map((n) => <Pressable key={n.id} accessibilityRole="button" onPress={() => (n.target.kind === "order" ? navigation.navigate("OrderDetail", { id: n.target.id }) : navigation.navigate("Pay"))}>
          <Card><Text variant="body" style={{ fontWeight: n.read ? "400" : "600" }}>{n.title}</Text></Card></Pressable>)}
    </Screen>
  );
}
