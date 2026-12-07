"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { getCutoff, makeT, otherLocale, splitHm, type Locale, type MessageKey } from "@mandiyaar/shared";
import { useServerNow, useSession } from "@/lib/hooks";
import { ThemeToggle } from "../ThemeToggle";
import { Logo } from "../Logo";

const links = [["order", "w.nav.order"], ["orders", "w.nav.orders"], ["khata", "w.nav.khata"], ["bills", "w.nav.bills"], ["standing", "w.nav.standing"]] as const;
/** Signed-in client website shell (W3-W8): top nav, cutoff banner, language/theme/logout. Drivers and mandi persons are sent to the app. */
export function SiteShell({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const t = makeT(locale); const s = useSession(); const router = useRouter(); const path = usePathname(); const now = useServerNow(); const c = getCutoff(now); const { h, m } = splitHm(c.msLeft);
  useEffect(() => { if (s === null) router.replace(`/${locale}/login`); else if (s && s.role !== "client") router.replace(`/${locale}/home`); }, [s, locale, router]);
  if (!s || s.role !== "client") return <main className="auth"><p>{t("common.loading")}</p></main>;
  const other = otherLocale(locale);
  const swap = path.replace(`/${locale}`, `/${other}`);
  return (
    <>
      <header className="nav"><div className="container nav-in">
        <Link href={`/${locale}/app/order`} className="brand" aria-label={t("brand.name")}><Logo /></Link>
        <nav className="nav-links" aria-label="Main" style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          {links.map(([k, key]) => <Link key={k} href={`/${locale}/app/${k}`} aria-current={path.endsWith(`/${k}`) ? "page" : undefined} style={{ fontWeight: path.endsWith(`/${k}`) ? 700 : 500, color: path.endsWith(`/${k}`) ? "var(--color-primary)" : undefined }}>{t(key as MessageKey)}</Link>)}
        </nav>
        <div className="nav-actions"><ThemeToggle label="Theme" /><Link className="icon-btn" href={swap} style={{ display: "grid", placeItems: "center" }} lang={other}>{t("nav.language")}</Link>
          <button className="btn btn-secondary" onClick={() => { try { localStorage.removeItem("session"); } catch {} router.replace(`/${locale}`); }}>{t("home.logout")}</button></div>
      </div></header>
      <div className="container" style={{ paddingBlock: 16 }}>
        <p className="alert" data-state={c.state} style={{ background: c.state === "closing-soon" ? "var(--color-warning-soft)" : c.state === "closed" ? "var(--color-accent-soft)" : "var(--color-primary-soft)", color: c.state === "closing-soon" ? "var(--color-warning-strong)" : c.state === "closed" ? "var(--color-accent-strong)" : "var(--color-primary)", fontWeight: 600 }}>
          {c.state === "closed" ? t("cutoff.banner.closed") : t(c.state === "closing-soon" ? "cutoff.banner.closing" : "cutoff.banner.countdown", { h, m })}</p>
      </div>
      <main className="container" style={{ paddingBottom: 48 }}>{children}</main>
    </>
  );
}
