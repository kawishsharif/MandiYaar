"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPhone, isValidPhone, isValidPin, makeT, mockAuth, normalizePhone, type Locale, type LoginError, type MessageKey } from "@mandiyaar/shared";
import { supportPhone } from "@/lib/config";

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
  const msg = error ? t(`login.error.${error}` as MessageKey, { phone: supportPhone }) : null;
  return (
    <main className="auth">
      <form className="card panel" onSubmit={submit} noValidate>
        <h1 className="h2" style={{ fontSize: 28 }}>{t("login.title")}</h1>
        {msg && <p role="alert" className={`alert${error === "pending" || error === "useApp" ? " warn" : ""}`}>{msg}</p>}
        <div className="field">
          <label htmlFor="phone">{t("login.phone")}</label>
          <input id="phone" className="input ltr" dir="ltr" inputMode="numeric" autoComplete="tel" placeholder={t("login.phoneHint")}
            value={phone} maxLength={13} aria-invalid={phoneBad} aria-describedby={phoneBad ? "phone-err" : undefined}
            onChange={(e) => setPhone(formatPhone(e.target.value.replace(/[^\d\s-]/g, "")))} />
          {phoneBad && <p id="phone-err" className="err">{t("login.error.phone")}</p>}
        </div>
        <div className="field">
          <label htmlFor="pin">{t("login.pin")}</label>
          <input id="pin" className="input ltr" dir="ltr" type="password" inputMode="numeric" autoComplete="current-password" maxLength={4}
            value={pin} aria-invalid={pinBad} aria-describedby={pinBad ? "pin-err" : undefined}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
          {pinBad && <p id="pin-err" className="err">{t("login.error.pin")}</p>}
        </div>
        <button className="btn btn-primary btn-block" disabled={busy} aria-busy={busy}>{busy ? t("common.loading") : t("login.submit")}</button>
        <Link className="link" href={`/${locale}/login?new=1`}>{t("login.noAccount")}</Link>
      </form>
    </main>
  );
}
