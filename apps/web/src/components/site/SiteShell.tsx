"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { makeT, otherLocale, type Locale, type MessageKey } from "@mandiyaar/shared";
import { hasSupportPhone, supportPhone } from "@/lib/config";
import { useProfile, useSession } from "@/lib/hooks";
import { ThemeToggle } from "../ThemeToggle";
import { Logo } from "../Logo";

const links = [["order", "w.nav.order"], ["orders", "w.nav.orders"], ["standing", "w.nav.standing"], ["khata", "w.nav.khata"], ["bills", "w.nav.bills"]] as const;
/** Signed-in client website shell (W3-W8): slim top bar (logo, nav, who + support). Drivers and mandi persons are sent to the app. */
export function SiteShell({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const t = makeT(locale); const s = useSession(); const router = useRouter(); const path = usePathname(); const { data: profile } = useProfile(s?.phone);
  useEffect(() => { if (s === null) router.replace(`/${locale}/login`); else if (s && s.role !== "client") router.replace(`/${locale}/home`); }, [s, locale, router]);
  if (!s || s.role !== "client") return <main className="auth"><p>{t("common.loading")}</p></main>;
  const other = otherLocale(locale); const swap = path.replace(`/${locale}`, `/${other}`);
  const cur = (k: string) => path.includes(`/app/${k}`);
  return (
    <>
      <header className="topbar"><div className="container topbar-in">
        <Link href={`/${locale}/app/order`} className="brand" aria-label={t("brand.name")}><Logo /><b>{t("brand.name")}</b></Link>
        <nav className="links" aria-label="Main">{links.map(([k, key]) => <Link key={k} href={`/${locale}/app/${k}`} aria-current={cur(k) ? "page" : undefined}>{t(key as MessageKey)}</Link>)}</nav>
        <div className="who"><span className="sup">{profile?.name ? `${profile.name} · ` : ""}{t("ws.support", { phone: (hasSupportPhone ? supportPhone : t("ws.phoneTbd")) })}</span>
          <ThemeToggle label="Theme" /><Link className="mini" href={swap} lang={other} style={{ display: "grid", placeItems: "center" }}>{t("nav.language")}</Link>
          <button className="mini" onClick={() => { try { localStorage.removeItem("session"); } catch {} router.replace(`/${locale}`); }}>{t("home.logout")}</button></div>
      </div></header>
      <main className="container" style={{ paddingBottom: 48 }}>{children}</main>
    </>
  );
}
