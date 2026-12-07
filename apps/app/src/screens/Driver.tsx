import { useState } from "react";
import { Image, Linking, Pressable, View } from "react-native";
import { backend, mapsUrl, type MessageKey, type Stop } from "@mandiyaar/shared";
import { useAsync } from "../hooks/useAsync";
import { usePhoto } from "../hooks/usePhoto";
import { queue } from "../data/services";
import { useI18n } from "../i18n";
import { PermissionDenied, useToast } from "../ui/banners";
import { Button, Card, EmptyState, ErrorState, Screen, SkeletonList } from "../ui/kit";
import { Text } from "../ui/Text";
import { useName } from "./client/names";

// D1 Today's run (+ D8 run complete)
export function RunScreen({ onOpen }: { onOpen: (s: Stop) => void }) {
  const { t } = useI18n(); const r = useAsync(() => backend.getRun());
  const open = r.data?.filter((s) => !s.done) ?? [];
  return (
    <Screen title={t("d.run.title")}>
      {r.loading && !r.data ? <SkeletonList h={88} /> : r.error && !r.data ? <ErrorState onRetry={r.reload} /> : !r.data?.length ? <EmptyState title={t("d.run.empty")} /> :
        <>
          {open.length === 0 && <Card tone="primary"><Text variant="h1">{t("d.done")}</Text></Card>}
          {r.data.map((s, i) => (
            <Pressable key={s.id} accessibilityRole="button" disabled={s.done} onPress={() => onOpen(s)} style={{ minHeight: 56, opacity: s.done ? 0.5 : 1 }}>
              <Card tone={s.done ? "primary" : undefined}><Text variant="caption" muted>{i === open.indexOf(s) && !s.done ? t("d.stop.next") : ""}</Text>
                <Text variant="bodyL" style={{ fontWeight: "600" }}>{s.client}</Text><Text variant="bodyL" muted>{s.area}</Text></Card></Pressable>))}
        </>}
    </Screen>
  );
}

// D4 Next stop + D5 delivery photo. Photo is the proof; no cash collection anywhere. Saved locally first.
export function StopScreen({ stop, onDone }: { stop: Stop; onDone: () => void }) {
  const { t } = useI18n(); const name = useName(); const toast = useToast(); const photo = usePhoto(); const [busy, setBusy] = useState(false);
  const confirm = async () => {
    if (!photo.uri) return; setBusy(true);
    await queue.enqueue("delivery", { stopId: stop.id, photoUri: photo.uri }, [photo.uri]); // local first
    void queue.flush(); toast(t("d.stop.saved"), { kind: "success" }); setBusy(false); onDone();
  };
  return (
    <Screen title={stop.client}>
      <Text variant="bodyL" muted>{stop.area}</Text>
      <Button size="L" kind="secondary" label={t("d.stop.maps")} onPress={() => void Linking.openURL(mapsUrl(stop.mapsQuery))} />
      <Text variant="h2">{t("d.stop.give")}</Text>
      {stop.items.map((i) => <Card key={i.productId + i.unit}><Text variant="bodyL">{name({ id: i.productId })}: {i.qty} {t(`unit.${i.unit}` as MessageKey)}</Text></Card>)}
      <Text variant="bodyL" muted>{t("d.stop.noCash")}</Text>
      {photo.denied && <PermissionDenied size="L" />}
      {photo.uri && <Image source={{ uri: photo.uri }} accessibilityLabel={t("d.stop.photo")} style={{ height: 200, borderRadius: 12 }} />}
      <Button size="L" kind="secondary" label={photo.uri ? t("photo.retake") : t("d.stop.photo")} onPress={() => void photo.take()} />
      <Button size="L" label={t("d.stop.confirm")} loading={busy} disabled={!photo.uri} onPress={confirm} />
    </Screen>
  );
}
export const _unused = View;
