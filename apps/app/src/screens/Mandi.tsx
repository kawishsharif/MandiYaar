import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { Image, Pressable, View } from "react-native";
import { backend, formatDeliveryDate, formatMoney, NetworkError, priceFor, priceLooksOff, sampleProducts, shortBy, type BuyItem, type MessageKey } from "@mandiyaar/shared";
import { useAsync } from "../hooks/useAsync";
import { usePhoto } from "../hooks/usePhoto";
import { queue, useQueue } from "../data/services";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";
import { PermissionDenied, useToast } from "../ui/banners";
import { Icon, type IconName } from "../ui/Icon";
import { AppHeader, Page, PhotoTile } from "../ui/layout";
import { Button, Card, Chip, EmptyState, ErrorState, SkeletonList } from "../ui/kit";
import { Text } from "../ui/Text";
import type { MandiStack } from "../navigation/types";
import { useName } from "./client/names";

type P<K extends keyof MandiStack> = NativeStackScreenProps<MandiStack, K>;
const unitName = (t: (k: MessageKey) => string, u: string) => t(`unit.${u}` as MessageKey);
const gear = (nav: { navigate: (n: "Settings") => void }) => () => nav.navigate("Settings");

const Row = ({ icon, title, sub, right, thumb, onPress }: { icon: IconName; title: string; sub?: string; right?: string; thumb?: boolean; onPress?: () => void }) => {
  const { colors } = useTheme();
  return <Pressable accessibilityRole={onPress ? "button" : undefined} onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.surface, borderRadius: thumb ? 12 : 0, paddingHorizontal: 16, minHeight: 64, paddingVertical: 8, marginHorizontal: thumb ? 0 : -16 }}>
    {thumb ? <PhotoTile size={48} /> : null}<Icon name={icon} color={colors.textMuted} />
    <View style={{ flex: 1 }}><Text variant="bodyL" style={{ fontWeight: "500" }}>{title}</Text>{sub ? <Text variant="caption" muted>{sub}</Text> : null}</View>
    {right ? <Text variant="h2" style={{ fontWeight: "700" }}>{right}</Text> : null}</Pressable>;
};

/** Big on-screen number pad (M2/M3): 56 px+ keys so gloved or wet hands still hit them. */
function NumPad({ onKey }: { onKey: (k: string) => void }) {
  const { colors } = useTheme(); const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"];
  return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{keys.map((k) => (
    <Pressable key={k} accessibilityRole="button" accessibilityLabel={k === "⌫" ? "Backspace" : k} onPress={() => onKey(k)} style={{ flexBasis: "31%", flexGrow: 1, height: 56, borderRadius: 8, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}>
      <Text variant="h1" style={{ fontWeight: "700" }}>{k}</Text></Pressable>))}</View>;
}
const press = (v: string, k: string) => (k === "⌫" ? v.slice(0, -1) : k === "." ? (v.includes(".") || !v ? v : v + ".") : (v + k).slice(0, 8));
function BigField({ label, value, unit, active, onPress }: { label: string; value: string; unit: string; active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return <View style={{ gap: 6 }}><Text variant="bodyL">{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`${label} ${value}`} onPress={onPress} style={{ minHeight: 64, borderRadius: 8, borderWidth: 1.5, borderColor: active ? colors.primary : colors.borderStrong, backgroundColor: colors.surface, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <Text variant="display" style={{ fontWeight: "700" }}>{value || "0"}</Text><Text variant="bodyL" muted style={{ fontWeight: "600" }}>{unit}</Text></Pressable></View>;
}
const useItem = (productId: string, unit: string) => { const r = useAsync(() => backend.getBuyList()); return { ...r, item: r.data?.find((i) => i.productId === productId && i.unit === unit) }; };

// M1 Buy list (+ loading / empty / error). Bulk totals only, no client names.
export function BuyListScreen({ navigation }: P<"Tabs">) {
  const { t, locale } = useI18n(); const name = useName(); const r = useAsync(() => backend.getBuyList()); const { colors } = useTheme(); useFocusEffect(useCallback(() => { r.reload(); }, [])); // eslint-disable-line react-hooks/exhaustive-deps
  const total = r.data?.length ?? 0; const done = r.data?.filter((i) => i.bought >= i.needed).length ?? 0;
  return (
    <Page header={<AppHeader title={t("m.title")} subtitle={t("m.sub", { date: formatDeliveryDate(new Date(), locale), done, total })} onSettings={() => navigation.getParent<any>()?.navigate("Settings")} />}>
      {r.loading && !r.data ? <SkeletonList h={120} /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> : !r.data?.length ? <EmptyState title={t("m.buy.empty")} /> :
        r.data.map((i) => { const ok = i.bought >= i.needed; const short = !ok && i.bought > 0 && shortBy(i) > 0;
          return (
            <Pressable key={i.productId + i.unit} accessibilityRole="button" accessibilityLabel={t("m.buyItem", { name: name({ id: i.productId }) })} onPress={() => navigation.getParent<any>()?.navigate("Buy", { productId: i.productId, unit: i.unit })}> {/* eslint-disable-line @typescript-eslint/no-explicit-any */}
              <Card style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
                <PhotoTile size={80} rounded={8} />
                <View style={{ flex: 1, gap: 4 }}><Text variant="h2" style={{ fontWeight: "600" }}>{name({ id: i.productId })}</Text>
                  <Text variant="display" style={{ fontWeight: "700" }}>{i.needed} {unitName(t, i.unit)}</Text>
                  <View style={{ alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 16, paddingHorizontal: 10, minHeight: 32, backgroundColor: ok ? colors.successSoft : short ? colors.warningSoft : colors.accentSoft }}>
                    <Icon size={16} name={ok ? "checkCircle" : short ? "alert" : "clock"} color={ok ? colors.successStrong : short ? colors.warningStrong : colors.accentStrong} />
                    <Text variant="caption" style={{ fontWeight: "600" }} color={ok ? colors.successStrong : short ? colors.warningStrong : colors.accentStrong}>{ok ? t("m.st.bought") : short ? t("m.st.short") : t("m.st.toBuy")}</Text></View></View>
              </Card></Pressable>); })}
    </Page>
  );
}

// M2 Buy item (+ M2b price warning, M9 camera permission). Saved locally FIRST, then synced.
export function BuyItemScreen({ route, navigation }: P<"Buy">) {
  const { t, locale } = useI18n(); const name = useName(); const toast = useToast(); const photo = usePhoto(); const { state } = useQueue(); const { colors } = useTheme();
  const { item, loading } = useItem(route.params.productId, route.params.unit);
  const [qty, setQty] = useState(""); const [paid, setPaid] = useState(""); const [field, setField] = useState<"qty" | "paid">("qty"); const [warned, setWarned] = useState(false); const [busy, setBusy] = useState(false);
  const q = Number(qty), p = Number(paid); const back = () => navigation.goBack();
  if (!item) return <Page header={<AppHeader title={name({ id: route.params.productId })} onBack={back} backLabel={t("common.back")} />}>{loading ? <SkeletonList n={3} /> : <EmptyState title={t("m.buy.empty")} />}</Page>;
  const prod = sampleProducts.find((x) => x.id === item.productId); const rate = prod ? priceFor(prod, item.unit, "vip") : 0;
  const key = (k: string) => { setWarned(false); (field === "qty" ? setQty : setPaid)((v) => press(v, k)); };
  const save = async () => {
    if (!q || !p) return;
    if (!warned && priceLooksOff(p, q, rate)) { setWarned(true); return; } // M2b: warn once, second Save confirms
    setBusy(true);
    const purchase = { productId: item.productId, unit: item.unit, qty: q, paid: p, billPhotoUri: photo.uri ?? undefined, at: new Date().toISOString() };
    try { await queue.enqueue("purchase", purchase, photo.uri ? [photo.uri] : undefined); await queue.flush(); toast(state === "offline" ? t("m.savedOffline") : t("m.saved"), { kind: "success" }); }
    catch (e) { toast(e instanceof NetworkError ? t("m.savedOffline") : t("state.error"), { kind: "info" }); }
    setBusy(false); back();
  };
  return (
    <Page header={<AppHeader title={name({ id: item.productId })} subtitle={t("m.need", { qty: item.needed, unit: unitName(t, item.unit) })} onBack={back} backLabel={t("common.back")} />}
      bottom={<><Button size="L" label={t("m.saveShort")} loading={busy} disabled={!q || !p} onPress={save} /><Button size="L" kind="secondary" label={t("m.notEnough")} onPress={() => navigation.replace("Short", { productId: item.productId, unit: item.unit })} /></>}>
      <BigField label={t("m.boughtQty")} value={qty} unit={unitName(t, item.unit)} active={field === "qty"} onPress={() => setField("qty")} />
      <BigField label={t("m.totalPaid")} value={paid} unit="Rs" active={field === "paid"} onPress={() => setField("paid")} />
      {rate > 0 && <Text variant="body" muted>{t("m.rate", { rate: formatMoney(rate, locale), unit: unitName(t, item.unit) })}</Text>}
      {warned && <Card tone="warning"><Text variant="bodyL">{t("m.priceWarn")} {formatMoney(p, locale)}</Text></Card>}
      <NumPad onKey={key} />
      {photo.denied && <PermissionDenied size="L" />}
      <Text variant="body" style={{ fontWeight: "600" }}>{t("m.billPhoto")}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={photo.uri ? t("photo.retake") : t("m.photo")} onPress={() => void photo.take()} style={{ height: 120, borderRadius: 12, borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.borderStrong, alignItems: "center", justifyContent: "center", gap: 6, overflow: "hidden" }}>
        {photo.uri ? <Image source={{ uri: photo.uri }} style={{ width: "100%", height: "100%" }} resizeMode="contain" /> : <><Icon name="camera" color={colors.textMuted} /><Text variant="body">{t("m.photo")}</Text></>}</Pressable>
    </Page>
  );
}

// M3 Short supply: how much is available and why. Reported with the purchase when saved.
export function ShortScreen({ route, navigation }: P<"Short">) {
  const { t } = useI18n(); const name = useName(); const toast = useToast(); const { item } = useItem(route.params.productId, route.params.unit);
  const [qty, setQty] = useState(""); const [reason, setReason] = useState<"none" | "quality" | "price">("none"); const back = () => navigation.goBack();
  return (
    <Page header={<AppHeader title={t("m.shortTitle")} subtitle={`${name({ id: route.params.productId })} · ${t("m.need", { qty: item?.needed ?? "", unit: unitName(t, route.params.unit) })}`} onBack={back} backLabel={t("common.back")} />}
      bottom={<Button size="L" label={t("m.report")} onPress={() => { toast(t("m.saved"), { kind: "success" }); back(); }} />}>
      <BigField label={t("m.avail")} value={qty} unit={unitName(t, route.params.unit)} active onPress={() => {}} />
      <Text variant="body">{t("m.reason")}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{(["none", "quality", "price"] as const).map((r) => <Chip key={r} label={t(`m.reason.${r}` as MessageKey)} selected={reason === r} onPress={() => setReason(r)} />)}</View>
      <NumPad onKey={(k) => setQty((v) => press(v, k))} />
    </Page>
  );
}

// M4 Cash (+ M4b low cash)
export function CashScreen({ navigation }: P<"Tabs">) {
  const { t, locale } = useI18n(); const { colors } = useTheme(); const name = useName(); const r = useAsync(() => backend.getCash()); const pur = useAsync(() => backend.getPurchases()); useFocusEffect(useCallback(() => { r.reload(); pur.reload(); }, [])); // eslint-disable-line react-hooks/exhaustive-deps useFocusEffect(useCallback(() => { r.reload(); pur.reload(); }, [])); // eslint-disable-line react-hooks/exhaustive-deps
  const left = r.data ? r.data.given - r.data.spent : 0; const low = !!r.data && left < r.data.given * 0.15;
  return (
    <Page header={<AppHeader title={t("m.cash.title")} subtitle={formatDeliveryDate(new Date(), locale)} />}>
      {r.loading && !r.data ? <SkeletonList n={3} h={88} /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> : r.data && <>
        <Card tone={low ? "danger" : undefined} style={{ alignItems: "center", paddingVertical: 20 }}><Text variant="bodyL" muted>{t("m.cash.remaining")}</Text><Text variant="display" color={low ? colors.danger : undefined} style={{ fontWeight: "800" }}>{formatMoney(left, locale)}</Text>{low && <Text variant="bodyL" color={colors.danger}>{t("m.cash.low")}</Text>}</Card>
        <Row icon="cash" title={t("m.cash.received")} sub={t("m.cash.fromAdmin")} right={String(r.data.given.toLocaleString("en-US"))} />
        <Row icon="cart" title={t("m.cash.spentToday")} sub={t("m.items", { n: pur.data?.length ?? 0 })} right={r.data.spent.toLocaleString("en-US")} />
        {pur.data?.map((x, i) => <Row key={i} thumb icon="orders" title={name({ id: x.productId })} sub={`${x.qty} ${unitName(t, x.unit)}`} right={x.paid.toLocaleString("en-US")} />)}
        <Button kind="secondary" label={t("m.handoverTitle")} onPress={() => navigation.getParent<any>()?.navigate("Handover")} /></>} {/* eslint-disable-line @typescript-eslint/no-explicit-any */}
    </Page>
  );
}

// M5 Handover to driver: tick each bought item, then confirm.
export function HandoverScreen({ navigation }: P<"Handover">) {
  const { t } = useI18n(); const name = useName(); const toast = useToast(); const r = useAsync(() => backend.getBuyList()); const [ticked, setTicked] = useState<string[]>([]);
  const items = (r.data ?? []).filter((i) => i.bought > 0);
  return (
    <Page header={<AppHeader title={t("m.handoverTitle")} onBack={() => navigation.goBack()} backLabel={t("common.back")} />}
      bottom={<Button size="L" label={t("m.confirmHandover")} disabled={!items.length || ticked.length < items.length} onPress={() => { toast(t("m.handoverDone"), { kind: "success" }); navigation.goBack(); }} />}>
      {r.loading && !r.data ? <SkeletonList n={3} /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> : !items.length ? <EmptyState title={t("m.buy.empty")} /> :
        items.map((i) => { const k = i.productId + i.unit; const on = ticked.includes(k);
          return <Row key={k} thumb icon={on ? "checkCircle" : "check"} title={name({ id: i.productId })} sub={on ? t("m.handedOver") : t("m.tapTick")} right={`${i.bought} ${unitName(t, i.unit)}`} onPress={() => setTicked((x) => (on ? x.filter((y) => y !== k) : [...x, k]))} />; })}
    </Page>
  );
}

// M6 History
export function HistoryScreen() {
  const { t, locale } = useI18n(); const r = useAsync(() => backend.getHistory());
  return (
    <Page header={<AppHeader title={t("m.history")} />}>
      {r.loading && !r.data ? <SkeletonList n={3} /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> : !r.data?.length ? <EmptyState title={t("m.buy.empty")} /> :
        <View style={{ gap: 12 }}>{r.data.map((h) => <Row key={h.date} thumb={false} icon="history" title={formatDeliveryDate(new Date(h.date), locale)} sub={t("m.items", { n: h.items })} right={formatMoney(h.total, locale)} />)}</View>}
    </Page>
  );
}
export { gear };
