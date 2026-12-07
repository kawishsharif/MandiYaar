import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMemo, useState } from "react";
import { ScrollView } from "react-native";
import { Pressable, TextInput, View } from "react-native";
import { NetworkError, backend, canEdit, cartTotal, clampQty, formatDeliveryDate, formatMoney, getCutoff, lineTotal, nearLimit, orderBlockers, overLimit, priceChanged, priceFor, splitHm, type Category, type MessageKey, type Product, type UnitCode } from "@mandiyaar/shared";
import { useAsync } from "../../hooks/useAsync";
import { cart, useCart, useProfile, useServerNow } from "../../data/services";
import { useI18n } from "../../i18n";
import { useTheme } from "../../theme";
import { useToast } from "../../ui/banners";
import { StateScreen } from "../../ui/StateScreen";
import { AppHeader, LogoMark, Page, Pill, PhotoTile, VoiceFab } from "../../ui/layout";
import { Icon } from "../../ui/Icon";
import { Button, Card, Chip, EmptyState, ErrorState, Input, QtyStepper, Screen, SkeletonList } from "../../ui/kit";
import { Text } from "../../ui/Text";
import type { ClientStack } from "../../navigation/types";
import { useName } from "./names";

type P<K extends keyof ClientStack> = NativeStackScreenProps<ClientStack, K>;

const fmtDate = (d: Date, l: "en" | "ur") => formatDeliveryDate(d, l);
const openNotifs = (nav: { getParent: () => any }) => nav.getParent()?.navigate("Notifications"); // eslint-disable-line @typescript-eslint/no-explicit-any

// C6 Home: header, cutoff banner, last order, standing order, khata balance with limit bar, today's prices, Repeat last order bar.
export function HomeScreen({ navigation }: P<"Tabs">) {
  const { t, locale } = useI18n(); const { colors } = useTheme(); const name = useName(); const toast = useToast(); const { profile } = useProfile();
  const orders = useAsync(() => backend.getOrders()); const khata = useAsync(() => backend.getKhata()); const products = useAsync(() => backend.getProducts()); const standing = useAsync(() => backend.getStandingOrders());
  const cutoff = getCutoff(useServerNow()); const { h, m } = splitHm(cutoff.msLeft);
  const last = orders.data?.find((o) => o.status !== "cancelled"); const k = khata.data; const limit = profile?.creditLimit ?? 0;
  const pct = k && limit ? Math.min(1, k.balance / limit) : 0; const over = k ? overLimit(k.balance, limit) : false; const near = k ? nearLimit(k.balance, limit) : false;
  const repeat = () => { last?.lines.forEach((l) => cart.set({ productId: l.productId, unit: l.unit, qty: l.qty, priceAtAdd: l.lockedPrice })); navigation.getParent<any>()?.navigate("Cart"); }; // eslint-disable-line @typescript-eslint/no-explicit-any
  const next = standing.data?.find((s) => s.active);
  return (
    <Page header={<AppHeader leading={<LogoMark />} title={t("brand.name")} subtitle={profile ? `${profile.name} · ${profile.area}` : undefined} onBell={() => openNotifs(navigation)} />}
      fab={profile?.aiBotEnabled ? <VoiceFab label={t("voice.open")} onPress={() => navigation.navigate("Voice")} /> : undefined}
      bottom={last ? <Button size="L" label={t("c.home.repeat")} onPress={repeat} /> : undefined}>
      <Pill icon="clock" text={cutoff.state === "closed" ? t("cutoff.banner.closed") : t(cutoff.state === "closing-soon" ? "cutoff.banner.closing" : "cutoff.banner.countdown", { h, m })} tone={cutoff.state === "closed" ? "warning" : cutoff.state === "closing-soon" ? "warning" : "primary"} />
      {orders.loading && !orders.data ? <SkeletonList n={1} h={150} /> : last ? (
        <Card><Text variant="body" muted>{t("c.home.lastOrder", { n: last.lines.length })}</Text><Text variant="numberXL">{formatMoney(last.total, locale)}</Text>
          <Text variant="body" style={{ fontWeight: "600" }}>{last.lines.map((l) => `${name({ id: l.productId })} ${l.qty} ${t(`unit.${l.unit}` as MessageKey)}`).join(", ")}</Text>
          <Text variant="body" muted>{t("c.home.deliveryBy", { date: fmtDate(new Date(last.deliveryDate), locale) })}</Text></Card>) : null}
      {next && <Pill icon="history" text={t("c.home.standingOn", { date: fmtDate(getCutoff(new Date(Date.now() + 86_400_000)).deliveryDate, locale) })} />}
      {k && (
        <Card>
          <Text variant="body" muted>{t("khata.title")} · {t("khata.balance")}</Text><Text variant="numberXL" color={over ? colors.danger : undefined}>{formatMoney(k.balance, locale)}</Text>
          {limit > 0 && <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: "hidden" }}><View style={{ width: `${pct * 100}%`, height: 8, backgroundColor: over ? colors.danger : near ? colors.warning : colors.primary }} /></View>}
          {limit > 0 && <Text variant="body" muted>{t("c.home.limitDue", { limit: formatMoney(limit, locale), date: k.dueAt ? fmtDate(new Date(k.dueAt), locale) : "—" })}</Text>}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><Icon name={over || near ? "alert" : "checkCircle"} size={18} color={over ? colors.danger : near ? colors.warningStrong : colors.success} />
            <Text variant="body" color={over ? colors.danger : near ? colors.warningStrong : colors.successStrong} style={{ fontWeight: "600" }}>{over ? t("khata.overLimit") : near ? t("khata.nearLimit") : t("khata.within")}</Text></View>
        </Card>)}
      <Text variant="h2">{t("c.home.prices")}</Text>
      {products.loading && !products.data ? <SkeletonList n={2} h={88} /> : products.data?.slice(0, 4).map((p) => { const u = p.units[0]; return (
        <Card key={p.id} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <PhotoTile uri={p.photoUrl} size={72} />
          <View style={{ flex: 1 }}><Text variant="h2" style={{ fontWeight: "700" }}>{locale === "ur" ? p.nameUr : p.nameEn}</Text>{locale === "en" && <Text variant="body" muted>{p.nameUr}</Text>}
            <Text variant="bodyL" style={{ fontWeight: "700" }}>{formatMoney(profile ? priceFor(p, u.code, profile.tier) : 0, locale)} / {t(`unit.${u.code}` as MessageKey)}</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel={`${t("p.add")} ${p.nameEn}`} onPress={() => navigation.getParent<any>()?.navigate("Product", { id: p.id })} style={{ width: 48, height: 48, borderRadius: 8, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }}><Icon name="plus" color={colors.onPrimary} /></Pressable>
        </Card>); })}
    </Page>
  );
}

// C7 Catalog (+ C7b no results, C7c past cutoff): header with tier and delivery date, search, category chips, 2-column cards, sticky cart bar.
export function CatalogScreen({ navigation }: P<"Tabs">) {
  const { t, locale } = useI18n(); const { colors } = useTheme(); const toast = useToast(); const name = useName();
  const { profile } = useProfile(); const r = useAsync(() => backend.getProducts());
  const [q, setQ] = useState(""); const [cat, setCat] = useState<Category>("sabzi"); const lines = useCart();
  const cutoff = getCutoff(useServerNow());
  const shown = useMemo(() => (r.data ?? []).filter((p) => p.category === cat && [p.nameEn, p.nameUr].some((n) => n.toLowerCase().includes(q.trim().toLowerCase()))), [r.data, cat, q]);
  const total = cartTotal(lines);
  return (
    <Page header={<AppHeader title={t("c.catalog.title")} subtitle={profile ? t("c.catalog.sub", { tier: t(`tier.${profile.tier === "vip" ? "vip" : profile.tier}` as MessageKey), date: fmtDate(cutoff.deliveryDate, locale) }) : undefined} onBell={() => openNotifs(navigation)} />}
      fab={profile?.aiBotEnabled ? <VoiceFab label={t("voice.open")} onPress={() => navigation.navigate("Voice")} /> : undefined}
      bottom={lines.length ? <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View><Text variant="caption" muted>{t(lines.length === 1 ? "c.catalog.items" : "c.catalog.itemsPlural", { n: lines.length })}</Text><Text variant="h1">{formatMoney(total, locale)}</Text></View>
        <Button size="L" label={t("c.catalog.viewCart")} onPress={() => navigation.getParent<any>()?.navigate("Cart")} style={{ paddingHorizontal: 28 }} /></View> : undefined}> {/* eslint-disable-line @typescript-eslint/no-explicit-any */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.surface }}>
        <Icon name="search" color={colors.textMuted} /><TextInput accessibilityLabel={t("c.catalog.search")} value={q} onChangeText={setQ} placeholder={t("c.catalog.search")} placeholderTextColor={colors.textMuted} style={{ flex: 1, fontSize: 16, color: colors.text }} /></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {(["sabzi", "fruit", "herbs", "others"] as const).map((c) => <Chip key={c} label={t(`cat.${c}` as MessageKey)} selected={cat === c} onPress={() => setCat(c)} />)}</ScrollView>
      {cutoff.state === "closed" && <Card tone="accent"><Text variant="body">{t("p.pastCutoff")}</Text></Card>}
      {r.loading && !r.data ? <SkeletonList h={220} /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> :
        shown.length === 0 ? <EmptyState title={t("c.catalog.empty", { q })} action={t("c.catalog.emptyAction")} onAction={() => { setQ(""); setCat("sabzi"); }} /> :
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>{shown.map((p) => {
          const u = p.units[0]; const l = lines.find((x) => x.productId === p.id);
          return (
            <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={name(p)} onPress={() => navigation.getParent<any>()?.navigate("Product", { id: p.id })} style={{ width: "48%", flexGrow: 1, opacity: p.inStock ? 1 : 0.55 }}>
              <Card style={{ padding: 12, gap: 6 }}>
                <PhotoTile uri={p.photoUrl} size="fill" />
                <Text variant="h2" style={{ fontWeight: "700" }}>{locale === "ur" ? p.nameUr : p.nameEn}</Text>{locale === "en" && <Text variant="body" muted>{p.nameUr}</Text>}
                <Text variant="bodyL" style={{ fontWeight: "700" }}>{p.inStock ? `${formatMoney(profile ? priceFor(p, u.code, profile.tier) : 0, locale)} / ${t(`unit.${u.code}` as MessageKey)}` : t("p.outOfStock")}</Text>
                {l && <View style={{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: colors.primarySoft, borderRadius: 999, paddingHorizontal: 10, minHeight: 28 }}><Icon name="cart" size={16} color={colors.primary} /><Text variant="caption" color={colors.primary} style={{ fontWeight: "600" }}>{t("c.catalog.inCart", { qty: l.qty, unit: t(`unit.${l.unit}` as MessageKey) })}</Text></View>}
                <View style={{ width: 48, height: 48, borderRadius: 8, backgroundColor: p.inStock ? colors.primary : colors.disabledBg, alignItems: "center", justifyContent: "center" }}><Icon name="plus" color={p.inStock ? colors.onPrimary : colors.disabledText} /></View>
              </Card></Pressable>); })}</View>}
    </Page>
  );
}

// C8 Product detail: bottom sheet over a dimmed catalog (transparent modal), tap outside to close.
export function ProductScreen({ route, navigation }: P<"Product">) {
  const { t, locale } = useI18n(); const name = useName(); const { profile } = useProfile(); const toast = useToast(); const { colors } = useTheme();
  const r = useAsync(() => backend.getProducts()); const p = r.data?.find((x) => x.id === route.params.id);
  const [unit, setUnit] = useState<UnitCode | null>(null); const [qty, setQty] = useState<number | null>(null);
  const close = () => navigation.goBack();
  const shell = (body: React.ReactNode) => <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(20,24,20,0.55)" }}><Pressable accessibilityRole="button" accessibilityLabel={t("common.back")} onPress={close} style={{ flex: 1 }} />{body}</View>;
  if (!p || !profile) return shell(<View style={{ backgroundColor: colors.bg, padding: 16 }}>{r.error ? <ErrorState onRetry={r.reload} /> : <SkeletonList n={3} />}</View>);
  const u = p.units.find((x) => x.code === (unit ?? p.units[0].code))!; const q = qty ?? u.min; const price = priceFor(p, u.code, profile.tier); const uname = t(`unit.${u.code}` as MessageKey);
  return shell(<View style={{ backgroundColor: colors.bg, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingTop: 16 }}>
    <ScrollView contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingBottom: 12 }}>
      <Card style={{ gap: 4 }}><Text variant="h1" accessibilityRole="header">{p.nameEn}</Text><Text variant="body" muted>{p.nameUr}</Text>
        <Text variant="numberXL">{formatMoney(price, locale)} / {uname}</Text><Text variant="caption" muted>{t("p.lockedMin", { min: u.min, unit: uname })}</Text></Card>
      <View style={{ height: 160, borderRadius: 12, overflow: "hidden" }}><PhotoTile uri={p.photoUrl} size="fill" rounded={12} /></View>
      {p.units.length > 1 && <View style={{ flexDirection: "row", gap: 8 }}>{p.units.map((x) => <Chip key={x.code} label={t(`unit.${x.code}` as MessageKey)} selected={x.code === u.code} onPress={() => { setUnit(x.code); setQty(null); }} />)}</View>}
      <Card style={{ alignItems: "center" }}><Text variant="body">{t("p.qty", { unit: uname })}</Text><QtyStepper value={q} step={u.step} min={u.min} onChange={(v) => setQty(clampQty(v, u))} a11yLabel={name(p)} /></Card>
    </ScrollView>
    <View style={{ padding: 16, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface }}>
      <Button size="L" label={p.inStock ? t("p.add") : t("p.outOfStock")} disabled={!p.inStock} onPress={() => { cart.set({ productId: p.id, unit: u.code, qty: q, priceAtAdd: price }); toast(t("p.inCart"), { kind: "success" }); close(); }} /></View>
  </View>);
}

// C9 Cart (+ C9b over limit, C9c past cutoff, C9d household minimum, C9e overdue bill, C9f empty, Price changed). Reached from the cart bar, not a tab.
export function CartScreen({ navigation }: P<"Cart">) {
  const { t, locale } = useI18n(); const name = useName(); const { colors } = useTheme(); const toast = useToast();
  const lines = useCart(); const { profile } = useProfile(); const products = useAsync(() => backend.getProducts()); const khata = useAsync(() => backend.getKhata());
  const [busy, setBusy] = useState(false); const [note, setNote] = useState(""); const cutoff = getCutoff(useServerNow());
  const back = () => navigation.goBack(); const [offline, setOffline] = useState(false);
  if (offline) return <StateScreen header={t("s.offline.title")} tone="warning" heading={t("s.offline.head")} body={t("s.offline.body")} primary={{ label: t("s.tryAgain"), onPress: () => setOffline(false) }} onBack={() => setOffline(false)} />;
  if (lines.length === 0) return <Page header={<AppHeader title={t("cart.title")} onBack={back} backLabel={t("common.back")} />}><EmptyState title={t("cart.empty")} action={t("cart.emptyAction")} onAction={back} /></Page>;
  if (!profile || !products.data || !khata.data) return <Page header={<AppHeader title={t("cart.title")} onBack={back} backLabel={t("common.back")} />}>{products.error ? <ErrorState onRetry={products.reload} /> : <SkeletonList n={3} h={120} />}</Page>;
  const total = cartTotal(lines);
  const blockers = orderBlockers({ total, cutoff: cutoff.state, tier: profile.tier, creditLimit: profile.creditLimit, balance: khata.data.balance, hasOverdueBill: profile.hasOverdueBill, householdMinimum: profile.householdMinimum, prepaid: profile.prepaid }, lines.length);
  const changed = priceChanged(lines, products.data, profile.tier);
  const place = async () => {
    setBusy(true);
    try { const o = await backend.placeOrder(lines, profile.tier); cart.clear(); navigation.replace("OrderPlaced", { id: o.id }); }
    catch (e) { if (e instanceof NetworkError) setOffline(true); else toast(t("state.error"), { kind: "error" }); } finally { setBusy(false); }
  };
  const vars = { balance: formatMoney(khata.data.balance, locale), limit: formatMoney(profile.creditLimit, locale), min: formatMoney(profile.householdMinimum, locale), more: formatMoney(Math.max(0, profile.householdMinimum - total), locale), date: fmtDate(cutoff.deliveryDate, locale) };
  return (
    <Page header={<AppHeader title={t("cart.titleN", { n: lines.length })} subtitle={t("cart.sub", { date: fmtDate(cutoff.deliveryDate, locale) })} onBack={back} backLabel={t("common.back")} />}
      bottom={<><View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text variant="bodyL">{t("cart.total")}</Text><Text variant="numberXL">{formatMoney(total, locale)}</Text></View>
        {blockers.some((b) => b !== "empty") && <Text variant="caption" muted>{t("cart.disabledWhy")}</Text>}
        <Button size="L" label={t("cart.placeOrder")} loading={busy} disabled={blockers.length > 0} onPress={place} /></>}>
      {cutoff.state === "closed" && <Card tone="accent"><Text variant="h2">{t("cart.pastCutoff.title")}</Text><Text variant="body">{t("cart.pastCutoff.body", vars)}</Text></Card>}
      {blockers.includes("overLimit") && <Card tone="danger"><Text variant="h2">{t("cart.overLimit.title")}</Text><Text variant="body">{t("cart.overLimit.body", vars)}</Text><Button kind="secondary" label={t("khata.pay")} onPress={() => navigation.navigate("Pay")} /></Card>}
      {blockers.includes("overdueBill") && <Card tone="danger"><Text variant="h2">{t("cart.overdue.title")}</Text><Text variant="body">{t("cart.overdue.body")}</Text></Card>}
      {blockers.includes("householdMin") && <Card tone="warning"><Text variant="h2">{t("cart.householdMin.title", vars)}</Text><Text variant="body">{t("cart.householdMin.body", vars)}</Text></Card>}
      {changed.length > 0 && <Card tone="warning"><Text variant="h2">{t("cart.priceChanged.title")}</Text><Text variant="body">{t("cart.priceChanged.body")}</Text>
        <Button kind="secondary" label={t("cart.update")} onPress={() => lines.forEach((l) => { const p = products.data!.find((x) => x.id === l.productId); if (p) cart.set({ ...l, priceAtAdd: priceFor(p, l.unit, profile.tier) }); })} /></Card>}
      {lines.map((l) => { const p = products.data!.find((x) => x.id === l.productId)!; const u = p.units.find((x) => x.code === l.unit)!; const unit = t(`unit.${l.unit}` as MessageKey);
        return (
          <Card key={l.productId + l.unit} style={{ borderColor: changed.includes(l.productId) ? colors.warning : colors.border, gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <PhotoTile uri={p.photoUrl} size={56} />
              <View style={{ flex: 1 }}><Text variant="bodyL" style={{ fontWeight: "600" }}>{name(p)}</Text><Text variant="caption" muted>{formatMoney(l.priceAtAdd, locale)} / {unit}</Text></View>
              <Text variant="h2" style={{ fontWeight: "700" }}>{formatMoney(lineTotal(l), locale)}</Text></View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <StepBtn sign={-1} onPress={() => (l.qty - u.step < u.min ? (cart.remove(l.productId, l.unit), toast(t("cart.remove"), { undo: () => cart.set(l) })) : cart.set({ ...l, qty: clampQty(l.qty - u.step, u) }))} label={`${name(p)} −`} />
              <View style={{ minWidth: 80, height: 48, borderRadius: 8, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}><Text variant="bodyL" style={{ fontWeight: "600" }}>{l.qty}</Text></View>
              <StepBtn sign={1} onPress={() => cart.set({ ...l, qty: clampQty(l.qty + u.step, u) })} label={`${name(p)} +`} />
              <Text variant="body" muted>{unit}</Text></View>
          </Card>); })}
      <View style={{ gap: 6 }}><Text variant="body" style={{ fontWeight: "600" }}>{t("cart.note")}</Text>
        <TextInput accessibilityLabel={t("cart.note")} value={note} onChangeText={setNote} placeholder={t("cart.notePh")} placeholderTextColor={colors.textMuted} style={{ minHeight: 48, borderWidth: 1.5, borderColor: colors.borderStrong, borderRadius: 8, paddingHorizontal: 14, fontSize: 16, color: colors.text, backgroundColor: colors.surface }} /></View>
      {blockers.length === 0 && <Pill icon="checkCircle" tone="success" text={t("cart.within")} />}
    </Page>
  );
}
function StepBtn({ sign, onPress, label }: { sign: -1 | 1; onPress: () => void; label: string }) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: 48, height: 48, borderRadius: 8, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}><Icon name={sign > 0 ? "plus" : "minus"} color={colors.primary} /></Pressable>;
}

// C10 Order placed (full screen for a big action)
export function OrderPlacedScreen({ route, navigation }: P<"OrderPlaced">) {
  const { t, locale } = useI18n(); const { colors } = useTheme(); const o = useAsync(() => backend.getOrder(route.params.id));
  return (
    <Page scroll={false} bottom={<><Button size="L" label={t("order.placed.view")} onPress={() => navigation.replace("OrderDetail", { id: route.params.id })} /><Button kind="ghost" label={t("order.placed.home")} onPress={() => navigation.popToTop()} /></>}>
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: 12 }}>
        <View style={{ width: "100%", height: 200, borderRadius: 16, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}><Icon name="checkCircle" size={72} color={colors.primary} /></View>
        <Text variant="h1" style={{ textAlign: "center" }}>{t("order.placed.titleN", { id: route.params.id })}</Text>
        {o.data && <Text variant="body" style={{ textAlign: "center" }}>{t("order.placed.delivery", { date: formatDeliveryDate(new Date(o.data.deliveryDate), locale) })}</Text>}
        <Text variant="body" muted style={{ textAlign: "center" }}>{t("order.placed.edit")}</Text>
      </View>
    </Page>
  );
}
export { canEdit };
