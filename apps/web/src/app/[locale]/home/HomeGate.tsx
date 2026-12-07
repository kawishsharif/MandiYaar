"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { makeT, mockAuth, roleHome, type Locale, type MessageKey, type Session } from "@mandiyaar/shared";

/** Placeholder for the role-based home (W3 for clients, admin dashboard for staff). Re-checks the role with the server. */
export function HomeGate({ locale }: { locale: Locale }) {
  const t = makeT(locale);
  const router = useRouter();
  const [s, setS] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    let raw: string | null = null;
    try { raw = localStorage.getItem("session"); } catch {}
    const token = raw ? (JSON.parse(raw) as Session).token : null;
    if (!token) return setS(null);
    mockAuth.me(token).then(setS);
  }, []);
  useEffect(() => { if (s === null) router.replace(`/${locale}/login`); }, [s, locale, router]);
  if (!s) return <main className="auth"><p>{t("common.loading")}</p></main>;
  return (
    <main className="auth"><div className="card panel">
      <h1 className="h2" style={{ fontSize: 28 }}>{t(`role.${s.role}` as MessageKey)}</h1>
      <p>{roleHome[s.role]}</p>
      <p className="muted">{t("home.signedInAs", { phone: s.phone })}</p>
      <button className="btn btn-secondary" onClick={() => { try { localStorage.removeItem("session"); } catch {} router.replace(`/${locale}/login`); }}>{t("home.logout")}</button>
    </div></main>
  );
}
