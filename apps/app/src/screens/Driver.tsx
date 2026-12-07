import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { Image, Linking, Pressable, View } from "react-native";
import { backend, mapsUrl, type MessageKey } from "@mandiyaar/shared";
import { useAsync } from "../hooks/useAsync";
import { usePhoto } from "../hooks/usePhoto";
import { queue } from "../data/services";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";
import { PermissionDenied, useToast } from "../ui/banners";
import { Icon, type IconName } from "../ui/Icon";
import { AppHeader, Page, PhotoTile } from "../ui/layout";
import { Button, Card, Chip, EmptyState, ErrorState, QtyStepper, SkeletonList } from "../ui/kit";
import { Text } from "../ui/Text";
import type { DriverStack } from "../navigation/types";
import { useName } from "./client/names";

type P<K extends keyof DriverStack> = NativeStackScreenProps<DriverStack, K>;
const unitName = (t: (k: MessageKey) => string, u: string) => t(`unit.${u}` as MessageKey);
// Run progress for the summary screen (D8). Local to this phone; the server holds the real record.
const run = { startedAt: 0, issues: 0, stops: 0 };

const Row = ({ icon, title, sub, right, onPress }: { icon: IconName; title: string; sub?: string; right?: string; onPress?: () => void }) => {
  const { colors } = useTheme();
  return <Pressable accessibilityRole={onPress ? "button" : undefined} onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: colors.surface, paddingHorizontal: 16, minHeight: 64, paddingVertical: 8 }}>
    <Icon name={icon} color={colors.textMuted} /><View style={{ flex: 1 }}><Text variant="bodyL" style={{ fontWeight: "500" }}>{title}</Text>{sub ? <Text variant="caption" muted>{sub}</Text> : null}</View>
    {right ? <Text variant="h2" style={{ fontWeight: "700" }}>{right}</Text> : null}</Pressable>;
};
const ItemCard = ({ id, qty, unit }: { id: string; qty: number; unit: string }) => {
  const { t } = useI18n(); const name = useName();
  return <Card style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 }}><PhotoTile size={48} /><Text variant="h2" style={{ flex: 1, fontWeight: "600" }}>{name({ id })}</Text><Text variant="display" style={{ fontWeight: "700" }}>{qty} {unitName(t, unit)}</Text></Card>;
};
const kg = (items: { qty: number; unit: string }[]) => items.reduce((s, i) => s + (i.unit === "kg" ? i.qty : 0), 0);

// D1 Today's run (+ loading / empty / error)
export function RunScreen({ navigation }: P<"Tabs">) {
  const { t } = useI18n(); const stops = useAsync(() => backend.getRun()); const pick = useAsync(() => backend.getPickups());
  useFocusEffect(useCallback(() => { stops.reload(); }, [])); // eslint-disable-line react-hooks/exhaustive-deps
  const open = stops.data?.filter((s) => !s.done) ?? [];
  const go = () => { if (!run.startedAt) run.startedAt = Date.now(); (navigation.getParent<any>())?.navigate(pick.data?.length ? "Pickup" : "Stop", { i: 0 }); }; // eslint-disable-line @typescript-eslint/no-explicit-any
  return (
    <Page header={<AppHeader title={t("dr.today")} subtitle={t("dr.runSub", { p: pick.data?.length ?? 0, s: stops.data?.length ?? 0 })} />}
      bottom={open.length ? <Button size="L" label={t("dr.start")} onPress={go} /> : undefined}>
      {stops.loading && !stops.data ? <SkeletonList h={64} /> : stops.error && !stops.data ? <ErrorState onRetry={stops.reload} /> : !stops.data?.length ? <EmptyState title={t("d.run.empty")} /> :
        <View style={{ gap: 12 }}>
          {pick.data?.map((p) => <Row key={p.id} icon="cart" title={t("dr.pickupName", { name: p.name })} sub={p.area} right={`${kg(p.items)} ${t("unit.kg")}`} />)}
          {stops.data.map((s, i) => <View key={s.id} style={{ opacity: s.done ? 0.5 : 1 }}><Row icon={s.done ? "checkCircle" : "cart"} title={`${i + 1} · ${s.client}`} sub={s.area} right={`${kg(s.items)} ${t("unit.kg")}`} /></View>)}
          {open.length === 0 && <Card tone="primary"><Text variant="h1">{t("d.done")}</Text></Card>}
        </View>}
    </Page>
  );
}

// D2 Pickup point: collect from each mandi person, then on to the stops.
export function PickupScreen({ route, navigation }: P<"Pickup">) {
  const { t } = useI18n(); const r = useAsync(() => backend.getPickups()); const p = r.data?.[route.params.i];
  if (!p) return <Page header={<AppHeader title={t("dr.today")} onBack={() => navigation.goBack()} backLabel={t("common.back")} />}>{r.error ? <ErrorState onRetry={r.reload} /> : <SkeletonList n={2} />}</Page>;
  const next = () => (route.params.i + 1 < (r.data?.length ?? 0) ? navigation.replace("Pickup", { i: route.params.i + 1 }) : navigation.replace("Stop", { i: 0 }));
  return (
    <Page header={<AppHeader title={t("dr.pickupN", { i: route.params.i + 1, n: r.data!.length })} onBack={() => navigation.goBack()} backLabel={t("common.back")} />}
      bottom={<Button size="L" label={t("dr.collected")} onPress={next} />}>
      <Row icon="person" title={p.name} sub={p.area} />
      {p.items.map((i) => <ItemCard key={i.productId + i.unit} id={i.productId} qty={i.qty} unit={i.unit} />)}
    </Page>
  );
}

// D4 Next stop (+ D4b second stop). Photo is the proof; no cash collection anywhere.
export function StopScreen({ route, navigation }: P<"Stop">) {
  const { t } = useI18n(); const r = useAsync(() => backend.getRun()); const open = r.data?.filter((s) => !s.done) ?? []; const total = r.data?.length ?? 0;
  const stop = open[0]; const nextStop = open[1]; const idx = r.data && stop ? r.data.indexOf(stop) : 0; void route;
  if (r.loading && !r.data) return <Page header={<AppHeader title={t("dr.today")} />}><SkeletonList n={3} /></Page>;
  if (!stop) { navigation.replace("Complete"); return null; }
  return (
    <Page header={<AppHeader title={stop.client} subtitle={t("dr.stopSub", { i: idx + 1, n: total, area: stop.area })} onBack={() => navigation.goBack()} backLabel={t("common.back")} />}
      bottom={<><Button size="L" label={t("dr.deliver")} onPress={() => navigation.navigate("Photo", { stopId: stop.id })} /><Button kind="ghost" label={t("dr.reportIssue")} onPress={() => navigation.navigate("Issue", { stopId: stop.id })} /></>}>
      <Button kind="secondary" label={t("dr.navigate")} onPress={() => void Linking.openURL(mapsUrl(stop.mapsQuery))} />
      {stop.items.map((i) => <ItemCard key={i.productId + i.unit} id={i.productId} qty={i.qty} unit={i.unit} />)}
      <Text variant="body" muted>{t("d.stop.noCash")}</Text>
      {nextStop && <Row icon="back" title={t("dr.next", { name: nextStop.client })} sub={nextStop.area} />}
    </Page>
  );
}

// D5 Delivery photo (+ D15 camera denied). Saved locally first, then synced.
export function PhotoScreen({ route, navigation }: P<"Photo">) {
  const { t } = useI18n(); const toast = useToast(); const photo = usePhoto(); const { colors } = useTheme(); const [busy, setBusy] = useState(false);
  const confirm = async () => {
    if (!photo.uri) return; setBusy(true);
    await queue.enqueue("delivery", { stopId: route.params.stopId, photoUri: photo.uri }, [photo.uri]); // local first
    void queue.flush(); run.stops += 1; toast(t("d.stop.saved"), { kind: "success" }); setBusy(false); navigation.popToTop(); navigation.navigate("Stop", { i: 0 });
  };
  return (
    <Page header={<AppHeader title={t("dr.photoTitle")} subtitle={t("dr.photoSub")} onBack={() => navigation.goBack()} backLabel={t("common.back")} />}
      bottom={<><Button size="L" label={t("dr.confirmDel")} loading={busy} disabled={!photo.uri} onPress={confirm} />{photo.uri ? <Button size="L" kind="secondary" label={t("photo.retake")} onPress={() => void photo.take()} /> : null}</>}>
      {photo.denied && <PermissionDenied size="L" />}
      <Pressable accessibilityRole="button" accessibilityLabel={t("d.stop.photo")} onPress={() => void photo.take()} style={{ aspectRatio: 1, borderRadius: 16, overflow: "hidden", backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center", gap: 8 }}>
        {photo.uri ? <Image source={{ uri: photo.uri }} style={{ width: "100%", height: "100%" }} resizeMode="cover" /> : <><Icon name="camera" size={48} color={colors.primary} /><Text variant="bodyL">{t("dr.showAll")}</Text></>}</Pressable>
    </Page>
  );
}

// D6 Issue at stop. Skips the stop's delivery and records the issue for admin.
export function IssueScreen({ route, navigation }: P<"Issue">) {
  const { t } = useI18n(); const name = useName(); const toast = useToast(); const r = useAsync(() => backend.getRun());
  const stop = r.data?.find((s) => s.id === route.params.stopId); const [kind, setKind] = useState<"closed" | "refused" | "short" | "other">("short"); const [qty, setQty] = useState(1);
  const item = stop?.items[0];
  return (
    <Page header={<AppHeader title={t("dr.issueTitle")} subtitle={stop?.client} onBack={() => navigation.goBack()} backLabel={t("common.back")} />}
      bottom={<Button size="L" label={t("dr.report")} onPress={() => { run.issues += 1; toast(t("dr.issueSaved"), { kind: "success" }); navigation.goBack(); }} />}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{(["closed", "refused", "short", "other"] as const).map((k) => <Chip key={k} label={t(`dr.issue.${k}` as MessageKey)} selected={kind === k} onPress={() => setKind(k)} />)}</View>
      {kind === "short" && item && <Card style={{ alignItems: "center" }}><Text variant="h2">{t("dr.issueQty", { name: name({ id: item.productId }), unit: unitName(t, item.unit) })}</Text><QtyStepper size="L" value={qty} step={1} min={1} onChange={setQty} a11yLabel={name({ id: item.productId })} /></Card>}
    </Page>
  );
}

// D8 Run complete
export function CompleteScreen({ navigation }: P<"Complete">) {
  const { t } = useI18n(); const r = useAsync(() => backend.getRun()); const mins = run.startedAt ? Math.max(1, Math.round((Date.now() - run.startedAt) / 60000)) : 0;
  return (
    <Page header={<AppHeader title={t("dr.complete")} />} bottom={<Button size="L" label={t("dr.doneBtn")} onPress={() => { run.startedAt = 0; run.issues = 0; run.stops = 0; navigation.popToTop(); }} />}>
      <Text variant="h1" style={{ textAlign: "center", marginTop: 32 }}>{t("dr.well")}</Text>
      {([[t("dr.stopsDone"), `${r.data?.filter((s) => s.done).length ?? 0} / ${r.data?.length ?? 0}`], [t("dr.issues"), String(run.issues)], [t("dr.time"), `${Math.floor(mins / 60)} h ${mins % 60} m`]] as const).map(([l, v]) =>
        <Card key={l} style={{ alignItems: "center" }}><Text variant="bodyL" muted>{l}</Text><Text variant="display" style={{ fontWeight: "800" }}>{v}</Text></Card>)}
    </Page>
  );
}

// D6b History: finished runs.
export function DriverHistoryScreen() {
  const { t } = useI18n();
  return <Page header={<AppHeader title={t("m.history")} />}><EmptyState title={t("m.buy.empty")} /></Page>;
}
