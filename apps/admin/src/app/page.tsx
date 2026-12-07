"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { admin, isValidPhone, isValidPin, normalizePhone } from "@mandiyaar/shared";
import { TooSmall } from "@/components/ui";

// A1 Login (staff). Same phone + PIN rule as the apps. Role comes from the server.
export default function Login() {
  const r = useRouter(); const [phone, setPhone] = useState(""); const [pin, setPin] = useState(""); const [touched, setTouched] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setTouched(true); if (busy || !isValidPhone(phone) || !isValidPin(pin)) return; setBusy(true); setErr("");
    try { const s = await admin.login(normalizePhone(phone), pin); if (typeof s === "string") return setErr(s === "locked" ? "Too many wrong tries. Ask a super admin to reset your PIN." : "Wrong number or PIN."); try { localStorage.setItem("staff", s.token); } catch {} r.push("/dashboard"); }
    catch { setErr("No connection. Check your internet and try again."); } finally { setBusy(false); }
  }
  return (<><TooSmall /><main className="auth-wrap"><form className="card" onSubmit={submit} noValidate style={{ padding: 32, width: 400, display: "grid", gap: 16 }}>
    <h1 style={{ fontSize: 24, fontWeight: 700 }}>MandiYaar Admin</h1>
    {err && <p className="alert" role="alert">{err}</p>}
    <div className="field"><label htmlFor="p">Mobile number</label><input id="p" className="input" inputMode="numeric" maxLength={13} value={phone} aria-invalid={touched && !isValidPhone(phone)} onChange={(e) => setPhone(e.target.value.replace(/[^\d\s-]/g, ""))} />{touched && !isValidPhone(phone) && <p className="err">Enter an 11-digit mobile number starting with 03.</p>}</div>
    <div className="field"><label htmlFor="n">PIN</label><input id="n" className="input" type="password" inputMode="numeric" maxLength={4} value={pin} aria-invalid={touched && !isValidPin(pin)} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />{touched && !isValidPin(pin) && <p className="err">Enter your 4-digit PIN.</p>}</div>
    <button className="btn btn-primary" disabled={busy} aria-busy={busy}>{busy ? "Signing in…" : "Sign in"}</button></form></main></>);
}
