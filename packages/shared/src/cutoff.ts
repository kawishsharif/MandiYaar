/** Order cutoff rules (guide 7.1). Always pass SERVER time, never the phone clock. */
export const CUTOFF_HOUR = 23; // 11:00 pm Asia/Karachi (admin-configurable later)
export const CLOSING_SOON_MINUTES = 60;
const TZ = "Asia/Karachi";

export type CutoffState = "countdown" | "closing-soon" | "closed";
export interface CutoffInfo { state: CutoffState; msLeft: number; deliveryDate: Date }

function karachiParts(d: Date) {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, s: +p.second };
}
// Pakistan has no DST (UTC+5), so Karachi wall time -> UTC is a fixed offset.
const karachiToUtc = (y: number, mo: number, d: number, h: number) => new Date(Date.UTC(y, mo - 1, d, h - 5));

export function getCutoff(serverNow: Date): CutoffInfo {
  const k = karachiParts(serverNow);
  const cutoff = karachiToUtc(k.y, k.mo, k.d, CUTOFF_HOUR);
  const msLeft = cutoff.getTime() - serverNow.getTime();
  const closed = msLeft <= 0;
  // Orders placed before cutoff are delivered tomorrow; after cutoff, the day after.
  const deliveryDate = new Date(karachiToUtc(k.y, k.mo, k.d, 12).getTime() + (closed ? 2 : 1) * 86_400_000);
  const state: CutoffState = closed ? "closed" : msLeft <= CLOSING_SOON_MINUTES * 60_000 ? "closing-soon" : "countdown";
  return { state, msLeft: Math.max(0, msLeft), deliveryDate };
}
export const splitHm = (ms: number) => ({ h: Math.floor(ms / 3_600_000), m: Math.floor((ms % 3_600_000) / 60_000) });
export const formatDeliveryDate = (d: Date, locale: "en" | "ur") =>
  new Intl.DateTimeFormat(locale === "ur" ? "ur-PK-u-nu-latn" : "en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" }).format(d);
