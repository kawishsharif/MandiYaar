import { useState } from "react";
import { Image, Pressable, View } from "react-native";
import { backend, formatMoney, NetworkError, priceLooksOff, priceFor, shortBy, type BuyItem, type MessageKey } from "@mandiyaar/shared";
import { useAsync } from "../hooks/useAsync";
import { usePhoto } from "../hooks/usePhoto";
import { queue, useQueue } from "../data/services";
import { useI18n } from "../i18n";
import { PermissionDenied, useToast } from "../ui/banners";
import { Button, Card, EmptyState, ErrorState, Input, Screen, SkeletonList } from "../ui/kit";
import { Text } from "../ui/Text";
import { useName } from "./client/names";

// Mandi person screens: 56 px targets, Body L text. Bulk totals only, no client names (M1).
export function BuyListScreen({ onOpen }: { onOpen: (i: BuyItem) => void }) {
  const { t } = useI18n(); const name = useName(); const r = useAsync(() => backend.getBuyList());
  return (
    <Screen title={t("m.buy.title")}>
      {r.loading && !r.data ? <SkeletonList h={88} /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> : !r.data?.length ? <EmptyState title={t("m.buy.empty")} /> :
        r.data.map((i) => (
          <Pressable key={i.productId + i.unit} accessibilityRole="button" accessibilityLabel={t("m.buyItem", { name: name({ id: i.productId }) })} onPress={() => onOpen(i)} style={{ minHeight: 56 }}>
            <Card tone={i.bought >= i.needed ? "primary" : undefined}>
              <Text variant="bodyL" style={{ fontWeight: "600" }}>{name({ id: i.productId })}</Text>
              <Text variant="bodyL" muted>{t("m.need", { qty: i.needed, unit: t(`unit.${i.unit}` as MessageKey) })} · {t("m.bought", { qty: i.bought })}</Text>
              {shortBy(i) > 0 && i.bought > 0 && <Text variant="body" color="#B93E1B">{t("m.short", { qty: shortBy(i), unit: t(`unit.${i.unit}` as MessageKey) })}</Text>}
            </Card></Pressable>))}
    </Screen>
  );
}

// M2 Buy item (+ M2b price warning, M3 short supply, M9 camera permission). Saved locally FIRST, then synced.
export function BuyItemScreen({ item, onDone }: { item: BuyItem; onDone: () => void }) {
  const { t, locale } = useI18n(); const name = useName(); const toast = useToast(); const photo = usePhoto(); const { state } = useQueue();
  const [qty, setQty] = useState(""); const [paid, setPaid] = useState(""); const [warned, setWarned] = useState(false); const [busy, setBusy] = useState(false);
  const q = Number(qty), p = Number(paid);
  const expected = (() => { const prod = require("@mandiyaar/shared").sampleProducts.find((x: { id: string }) => x.id === item.productId); return prod ? priceFor(prod, item.unit, "vip") : 0; })();
  const save = async () => {
    if (!q || !p) return;
    if (!warned && priceLooksOff(p, q, expected)) { setWarned(true); return; } // M2b: warn once, second Save confirms
    setBusy(true);
    const purchase = { productId: item.productId, unit: item.unit, qty: q, paid: p, billPhotoUri: photo.uri ?? undefined, at: new Date().toISOString() };
    try {
      await queue.enqueue("purchase", purchase, photo.uri ? [photo.uri] : undefined); // local first, always
      await queue.flush();
      toast(state === "offline" ? t("m.savedOffline") : t("m.saved"), { kind: "success" });
    } catch (e) { toast(e instanceof NetworkError ? t("m.savedOffline") : t("state.error"), { kind: "info" }); }
    setBusy(false); onDone();
  };
  return (
    <Screen title={name({ id: item.productId })}>
      <Text variant="bodyL" muted>{t("m.need", { qty: item.needed, unit: t(`unit.${item.unit}` as MessageKey) })}</Text>
      <Input size="L" label={t("m.qty")} keyboardType="decimal-pad" value={qty} onChangeText={(v) => { setQty(v.replace(/[^\d.]/g, "")); setWarned(false); }} />
      <Input size="L" label={t("m.paid")} keyboardType="number-pad" value={paid} onChangeText={(v) => { setPaid(v.replace(/\D/g, "")); setWarned(false); }} />
      {q > 0 && q < item.needed && <Card tone="warning"><Text variant="bodyL">{t("m.short", { qty: +(item.needed - q).toFixed(2), unit: t(`unit.${item.unit}` as MessageKey) })}</Text></Card>}
      {warned && <Card tone="warning"><Text variant="bodyL">{t("m.priceWarn")} {formatMoney(p, locale)}</Text></Card>}
      {photo.denied && <PermissionDenied size="L" />}
      {photo.uri && <Image source={{ uri: photo.uri }} accessibilityLabel={t("m.photo")} style={{ height: 180, borderRadius: 12 }} />}
      <Button size="L" kind="secondary" label={photo.uri ? t("photo.retake") : t("m.photo")} onPress={() => void photo.take()} />
      <Button size="L" label={t("m.save")} loading={busy} disabled={!q || !p} onPress={save} />
    </Screen>
  );
}

// M4 Cash (+ M4b low cash)
export function CashScreen() {
  const { t, locale } = useI18n(); const r = useAsync(() => backend.getCash());
  const left = r.data ? r.data.given - r.data.spent : 0;
  return (
    <Screen title={t("m.cash.title")}>
      {r.loading && !r.data ? <SkeletonList n={3} h={88} /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> : r.data && <>
        <Card><Text variant="bodyL" muted>{t("m.cash.given")}</Text><Text variant="numberXL">{formatMoney(r.data.given, locale)}</Text></Card>
        <Card><Text variant="bodyL" muted>{t("m.cash.spent")}</Text><Text variant="numberXL">{formatMoney(r.data.spent, locale)}</Text></Card>
        <Card tone={left < r.data.given * 0.15 ? "danger" : "primary"}><Text variant="bodyL" muted>{t("m.cash.left")}</Text><Text variant="numberXL">{formatMoney(left, locale)}</Text>
          {left < r.data.given * 0.15 && <Text variant="bodyL" color="#C62828">{t("m.cash.low")}</Text>}</Card></>}
    </Screen>
  );
}
export const HandoverScreen = () => { const { t } = useI18n(); return <Screen title={t("m.handover")}><Text variant="bodyL">{t("m.handover.body")}</Text></Screen>; };
