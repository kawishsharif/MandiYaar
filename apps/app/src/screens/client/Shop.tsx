import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { backend, canEdit, cartTotal, clampQty, formatDeliveryDate, formatMoney, getCutoff, lineTotal, orderBlockers, priceChanged, priceFor, type Category, type MessageKey, type Product, type UnitCode } from "@mandiyaar/shared";
import { useAsync } from "../../hooks/useAsync";
import { cart, useCart, useProfile, useServerNow } from "../../data/services";
import { useI18n } from "../../i18n";
import { useTheme } from "../../theme";
import { CutoffBanner, BalanceCard, useToast } from "../../ui/banners";
import { Button, Card, Chip, EmptyState, ErrorState, Input, QtyStepper, Screen, SkeletonList } from "../../ui/kit";
import { Text } from "../../ui/Text";
import type { ClientStack } from "../../navigation/types";

type P<K extends keyof ClientStack> = NativeStackScreenProps<ClientStack, K>;
const useName = () => { const { locale } = useI18n(); return (p: Product) => (locale === "ur" ? p.nameUr : p.nameEn); };

// C6 Home
export function HomeScreen({ navigation }: P<"Tabs">) {
  const { t, locale } = useI18n(); const { profile } = useProfile(); const orders = useAsync(() => backend.getOrders());
  const khata = useAsync(() => backend.getKhata()); const toast = useToast(); const lines = useCart();
  const last = orders.data?.[0];
  return (
    <Screen title={t("tab.home")}>
      <CutoffBanner />
      {khata.data && <BalanceCard balance={khata.data.balance} limit={profile?.creditLimit ?? 0} />}
      <Card>
        <Text variant="h2">{t("c.home.reorder")}</Text>
        <Text variant="body" muted>{t("c.home.reorderBody")}</Text>
        <Button label={t("c.home.reorder")} disabled={!last} onPress={() => { last?.lines.forEach((l) => cart.set({ productId: l.productId, unit: l.unit, qty: l.qty, priceAtAdd: l.lockedPrice })); toast(t("p.inCart"), { kind: "success" }); navigation.navigate("Tabs"); }} />
      </Card>
      <Card><Text variant="h2">{t("c.home.standing")}</Text><Text variant="body" muted>{lines.length ? formatMoney(cartTotal(lines), locale) : t("orders.empty")}</Text></Card>
    </Screen>
  );
}

// C7 Catalog (+ C7b no results, C7c past cutoff banner)
export function CatalogScreen({ navigation }: P<"Tabs">) {
  const { t, locale } = useI18n(); const name = useName(); const { colors } = useTheme();
  const { profile } = useProfile(); const r = useAsync(() => backend.getProducts());
  const [q, setQ] = useState(""); const [cat, setCat] = useState<Category | "all">("all"); const lines = useCart();
  const shown = useMemo(() => (r.data ?? []).filter((p) => (cat === "all" || p.category === cat) && name(p).toLowerCase().includes(q.trim().toLowerCase())), [r.data, cat, q, name]);
  const cutoff = getCutoff(useServerNow());
  return (
    <Screen title={t("c.catalog.title")}>
      <CutoffBanner />
      <Input label={t("c.catalog.search")} value={q} onChangeText={setQ} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {(["all", "sabzi", "fruit", "herbs", "others"] as const).map((c) => <Chip key={c} label={t(`cat.${c}` as MessageKey)} selected={cat === c} onPress={() => setCat(c)} />)}
      </View>
      {cutoff.state === "closed" && <Card tone="accent"><Text variant="body">{t("p.pastCutoff")}</Text></Card>}
      {r.loading && !r.data ? <SkeletonList h={80} /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> :
        shown.length === 0 ? <EmptyState title={t("c.catalog.empty", { q })} action={t("c.catalog.emptyAction")} onAction={() => { setQ(""); setCat("all"); }} /> :
        shown.map((p) => {
          const u = p.units[0]; const inCart = lines.some((l) => l.productId === p.id);
          return (
            <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={name(p)} onPress={() => navigation.getParent<any>()?.navigate("Product", { id: p.id })} // eslint-disable-line @typescript-eslint/no-explicit-any
              style={{ opacity: p.inStock ? 1 : 0.55 }}>
              <Card style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderColor: inCart ? colors.primary : colors.border }}>
                <View style={{ flex: 1 }}><Text variant="bodyL" style={{ fontWeight: "600" }}>{name(p)}</Text>
                  <Text variant="caption" muted>{p.inStock ? `${formatMoney(profile ? priceFor(p, u.code, profile.tier) : 0, locale)} · ${t("p.perUnit", { unit: t(`unit.${u.code}` as MessageKey) })}` : t("p.outOfStock")}</Text></View>
                {inCart && <Text variant="caption" color={colors.primary} style={{ fontWeight: "600" }}>{t("p.inCart")}</Text>}
              </Card>
            </Pressable>);
        })}
    </Screen>
  );
}

// C8 Product detail
export function ProductScreen({ route, navigation }: P<"Product">) {
  const { t, locale } = useI18n(); const name = useName(); const { profile } = useProfile(); const toast = useToast();
  const r = useAsync(() => backend.getProducts()); const p = r.data?.find((x) => x.id === route.params.id);
  const [unit, setUnit] = useState<UnitCode | null>(null); const [qty, setQty] = useState<number | null>(null);
  if (!p || !profile) return <Screen>{r.error ? <ErrorState onRetry={r.reload} /> : <SkeletonList n={3} />}</Screen>;
  const u = p.units.find((x) => x.code === (unit ?? p.units[0].code))!; const q = qty ?? u.min; const price = priceFor(p, u.code, profile.tier);
  return (
    <Screen title={name(p)}>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {p.units.map((x) => <Chip key={x.code} label={t(`unit.${x.code}` as MessageKey)} selected={x.code === u.code} onPress={() => { setUnit(x.code); setQty(null); }} />)}
      </View>
      <Text variant="numberXL">{formatMoney(price, locale)}</Text>
      <Text variant="caption" muted>{t("p.perUnit", { unit: t(`unit.${u.code}` as MessageKey) })} · {t("p.locked")}</Text>
      <QtyStepper value={q} step={u.step} min={u.min} onChange={(v) => setQty(clampQty(v, u))} a11yLabel={name(p)} />
      <Text variant="bodyL" style={{ fontWeight: "600" }}>{formatMoney(Math.round(q * price), locale)}</Text>
      <Button label={p.inStock ? t("p.add") : t("p.outOfStock")} disabled={!p.inStock} onPress={() => { cart.set({ productId: p.id, unit: u.code, qty: q, priceAtAdd: price }); toast(t("p.inCart"), { kind: "success" }); navigation.goBack(); }} />
    </Screen>
  );
}

// C9 Cart: states b over limit, c past cutoff, d household minimum, e overdue block, f empty, g after edit, + Price changed
export function CartScreen({ navigation }: P<"Tabs">) {
  const { t, locale } = useI18n(); const name = useName(); const { colors } = useTheme(); const toast = useToast();
  const lines = useCart(); const { profile } = useProfile(); const products = useAsync(() => backend.getProducts()); const khata = useAsync(() => backend.getKhata());
  const [busy, setBusy] = useState(false); const now = useServerNow(); const cutoff = getCutoff(now);
  if (lines.length === 0) return <Screen title={t("cart.title")}><EmptyState title={t("cart.empty")} action={t("cart.emptyAction")} onAction={() => navigation.navigate("Tabs")} /></Screen>;
  if (!profile || !products.data || !khata.data) return <Screen title={t("cart.title")}>{products.error ? <ErrorState onRetry={products.reload} /> : <SkeletonList n={3} />}</Screen>;
  const total = cartTotal(lines);
  const blockers = orderBlockers({ total, cutoff: cutoff.state, tier: profile.tier, creditLimit: profile.creditLimit, balance: khata.data.balance, hasOverdueBill: profile.hasOverdueBill, householdMinimum: profile.householdMinimum, prepaid: profile.prepaid }, lines.length);
  const changed = priceChanged(lines, products.data, profile.tier);
  const place = async () => {
    setBusy(true);
    try { const o = await backend.placeOrder(lines, profile.tier); cart.clear(); navigation.getParent<any>()?.navigate("OrderPlaced", { id: o.id }); } // eslint-disable-line @typescript-eslint/no-explicit-any
    catch { toast(t("state.error"), { kind: "error" }); } finally { setBusy(false); }
  };
  const vars = { balance: formatMoney(khata.data.balance, locale), limit: formatMoney(profile.creditLimit, locale), min: formatMoney(profile.householdMinimum, locale), more: formatMoney(Math.max(0, profile.householdMinimum - total), locale), date: formatDeliveryDate(cutoff.deliveryDate, locale) };
  return (
    <Screen title={t("cart.title")}>
      <CutoffBanner />
      {cutoff.state === "closed" && <Card tone="accent"><Text variant="h2">{t("cart.pastCutoff.title")}</Text><Text variant="body">{t("cart.pastCutoff.body", vars)}</Text></Card>}
      {blockers.includes("overLimit") && <Card tone="danger"><Text variant="h2">{t("cart.overLimit.title")}</Text><Text variant="body">{t("cart.overLimit.body", vars)}</Text><Button kind="secondary" label={t("khata.pay")} onPress={() => navigation.getParent<any>()?.navigate("Pay")} /></Card>} {/* eslint-disable-line @typescript-eslint/no-explicit-any */}
      {blockers.includes("overdueBill") && <Card tone="danger"><Text variant="h2">{t("cart.overdue.title")}</Text><Text variant="body">{t("cart.overdue.body")}</Text></Card>}
      {blockers.includes("householdMin") && <Card tone="warning"><Text variant="h2">{t("cart.householdMin.title", vars)}</Text><Text variant="body">{t("cart.householdMin.body", vars)}</Text></Card>}
      {changed.length > 0 && <Card tone="warning"><Text variant="h2">{t("cart.priceChanged.title")}</Text><Text variant="body">{t("cart.priceChanged.body")}</Text>
        <Button kind="secondary" label={t("cart.update")} onPress={() => lines.forEach((l) => { const p = products.data!.find((x) => x.id === l.productId); if (p) cart.set({ ...l, priceAtAdd: priceFor(p, l.unit, profile.tier) }); })} /></Card>}
      {lines.map((l) => { const p = products.data!.find((x) => x.id === l.productId)!; const u = p.units.find((x) => x.code === l.unit)!;
        return (
          <Card key={l.productId + l.unit} style={{ borderColor: changed.includes(l.productId) ? colors.warning : colors.border }}>
            <Text variant="bodyL" style={{ fontWeight: "600" }}>{name(p)} · {t(`unit.${l.unit}` as MessageKey)}</Text>
            <Text variant="caption" muted>{formatMoney(l.priceAtAdd, locale)} · {t("p.perUnit", { unit: t(`unit.${l.unit}` as MessageKey) })}</Text>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <QtyStepper value={l.qty} step={u.step} min={u.min} a11yLabel={name(p)} onChange={(v) => cart.set({ ...l, qty: clampQty(v, u) })} />
              <Text variant="bodyL" style={{ fontWeight: "600" }}>{formatMoney(lineTotal(l), locale)}</Text>
            </View>
            <Button kind="ghost" label={t("cart.remove")} onPress={() => { cart.remove(l.productId, l.unit); toast(t("cart.remove"), { undo: () => cart.set(l) }); }} />
          </Card>); })}
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text variant="h2">{t("cart.total")}</Text><Text variant="h2">{formatMoney(total, locale)}</Text></View>
      {blockers.some((b) => b !== "empty") && <Text variant="caption" muted>{t("cart.disabledWhy")}</Text>}
      <Button size="L" label={t("cart.placeOrder")} loading={busy} disabled={blockers.length > 0 || products.error != null} onPress={place} />
    </Screen>
  );
}

// C10 Order placed (full screen for a big action)
export function OrderPlacedScreen({ route, navigation }: P<"OrderPlaced">) {
  const { t, locale } = useI18n(); const o = useAsync(() => backend.getOrder(route.params.id));
  return (
    <Screen><View style={{ alignItems: "center", gap: 16, paddingTop: 48 }}>
      <Text variant="display" style={{ textAlign: "center" }}>{t("order.placed.title")}</Text>
      <Text variant="bodyL" muted style={{ textAlign: "center" }}>{o.data ? t("order.placed.body", { date: formatDeliveryDate(new Date(o.data.deliveryDate), locale) }) : ""}</Text>
      <Button label={t("order.placed.view")} onPress={() => navigation.replace("OrderDetail", { id: route.params.id })} />
      <Button kind="ghost" label={t("order.placed.home")} onPress={() => navigation.popToTop()} />
    </View></Screen>
  );
}
export { canEdit };
