"use client";
import { useEffect, useState } from "react";
import { formatDeliveryDate, getCutoff, makeT, splitHm, type Locale } from "@mandiyaar/shared";

/** Countdown from SERVER time: offset = serverNow - phone clock at load (guide 7.1). Also covers L5 (after 11 pm). */
export function CutoffCard({ locale, serverNow }: { locale: Locale; serverNow: string }) {
  const t = makeT(locale);
  const [offset] = useState(() => new Date(serverNow).getTime() - Date.now());
  const [now, setNow] = useState(() => new Date(serverNow));
  useEffect(() => {
    const tick = () => setNow(new Date(Date.now() + offset));
    tick();
    const id = setInterval(tick, 15_000);
    return () => clearInterval(id);
  }, [offset]);
  const c = getCutoff(now);
  const { h, m } = splitHm(c.msLeft);
  const date = formatDeliveryDate(c.deliveryDate, locale);
  return (
    <aside className="card cutoff" data-state={c.state} aria-live="polite">
      <p className="cutoff-label">{c.state === "closed" ? t("cutoff.closed") : t("cutoff.opensIn")}</p>
      <p className="cutoff-num ltr">{c.state === "closed" ? t("cutoff.nextDelivery") : t("cutoff.hours", { h, m })}</p>
      <div className="kv"><span>{t("cutoff.cutoff")}</span><span>{t("cutoff.time")}</span></div>
      <div className="kv"><span>{t("cutoff.delivery")}</span><span>{t("cutoff.deliveryBy", { date })}</span></div>
    </aside>
  );
}
