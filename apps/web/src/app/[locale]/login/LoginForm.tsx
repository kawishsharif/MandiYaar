"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPhone, isValidPhone, isValidPin, makeT, mockAuth, normalizePhone, type Locale, type LoginError, type MessageKey } from "@mandiyaar/shared";
import { hasSupportPhone, supportPhone } from "@/lib/config";
import { Logo } from "@/components/Logo";

// Sign in = mobile number + 4-digit PIN. No SMS/OTP. The SERVER returns the role; the user never picks one (guide 1.1, 7.3).
export function LoginForm({ locale }: { locale: Locale }) {
  const t = makeT(locale);
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<LoginError | "useApp" | null>(null);
  const phoneBad = touched && !isValidPhone(phone);
  const pinBad = touched && !isValidPin(pin);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (busy || !isValidPhone(phone) || !isValidPin(pin)) return;
    setBusy(true); setError(null);
    try {
      const r = await mockAuth.login(normalizePhone(phone), pin); // swap for the real API client
      if (!r.ok) return setError(r.error);
      if (r.session.role === "driver" || r.session.role === "mandi") return setError("useApp");
      try { localStorage.setItem("session", JSON.stringify(r.session)); } catch {}
      router.push(r.session.role === "client" ? `/${locale}/app/order` : `/${locale}/home`);
    } catch { setError("network"); } finally { setBusy(false); }
  }
  const msg = error ? t(`login.error.${error}` as MessageKey, { phone: (hasSupportPhone ? supportPhone : t("ws.phoneTbd")) }) : null;
  return (
    <>
      <header className="topbar"><div className="container topbar-in" style={{ gridTemplateColumns: "1fr auto" }}>
        <Link href={`/${locale}`} className="brand" aria-label={t("brand.name")}><Logo /><b>{t("brand.name")}</b></Link>
        <Link className="btn btn-primary" style={{ minHeight: 40 }} href={`/${locale}/signup`}>{t("ws.becomeClient")}</Link></div></header>
      <main className="container two" style={{ paddingBlock: 24 }}>
        <form onSubmit={submit} noValidate style={{ display: "grid", gap: 12, maxWidth: 440 }}>
          <h1 className="page-title" style={{ margin: 0, fontSize: 32 }}>{t("ws.loginTitle")}</h1>
          {msg && <p role="alert" className={`alert${error === "pending" || error === "useApp" ? " warn" : ""}`}>{msg}</p>}
          <div className="field">
            <label htmlFor="phone" style={{ fontSize: 13, fontWeight: 500 }}>{t("login.phoneLabel")}</label>
            <input id="phone" className="input ltr" dir="ltr" inputMode="numeric" autoComplete="tel" placeholder="+92 300 1234567"
              value={phone} maxLength={13} aria-invalid={phoneBad} aria-describedby={phoneBad ? "phone-err" : undefined}
              onChange={(e) => setPhone(formatPhone(e.target.value.replace(/[^\d\s-]/g, "")))} />
            {phoneBad && <p id="phone-err" className="err">{t("login.error.phone")}</p>}
          </div>
          <div className="field">
            <label htmlFor="pin" style={{ fontSize: 13, fontWeight: 500 }}>{t("login.pinLabel")}</label>
            <input id="pin" className="input ltr" dir="ltr" type="password" inputMode="numeric" autoComplete="current-password" maxLength={4}
              value={pin} aria-invalid={pinBad} aria-describedby={pinBad ? "pin-err" : undefined}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
            {pinBad && <p id="pin-err" className="err">{t("login.error.pin")}</p>}
          </div>
          <button className="btn btn-primary" style={{ justifySelf: "start" }} disabled={busy} aria-busy={busy}>{busy ? t("common.loading") : t("login.submitBtn")}</button>
          <p className="muted" style={{ fontSize: 13 }}>{t("ws.forgot")} {(hasSupportPhone ? supportPhone : t("ws.phoneTbd"))}</p>
        </form>
        <div className="hero-img" role="img" aria-label="" />
      </main>
    </>
  );
}
