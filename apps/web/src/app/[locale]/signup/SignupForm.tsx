"use client";
import Link from "next/link";
import { useState } from "react";
import { isValidPhone, makeT, normalizePhone, formatPhone, type Locale } from "@mandiyaar/shared";
import { Logo } from "@/components/Logo";

/** W9 Become a client. Not connected to a backend yet: validates, then shows "request received". */
export function SignupForm({ locale }: { locale: Locale }) {
  const t = makeT(locale); const [f, setF] = useState({ name: "", owner: "", phone: "", cnic: "", type: "", address: "" }); const [touched, setTouched] = useState(false); const [done, setDone] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((p) => ({ ...p, [k]: k === "phone" ? formatPhone(e.target.value.replace(/[^\d\s-]/g, "")) : e.target.value }));
  const bad = { name: !f.name.trim(), phone: !isValidPhone(normalizePhone(f.phone)), cnic: !/^\d{5}-?\d{7}-?\d$/.test(f.cnic), address: !f.address.trim() };
  const submit = (e: React.FormEvent) => { e.preventDefault(); setTouched(true); if (Object.values(bad).some(Boolean)) return; setDone(true); };
  const fld = (id: keyof typeof f, label: string, ph: string, invalid: boolean, ltr = false) => (
    <div className="field"><label htmlFor={id} style={{ fontSize: 13, fontWeight: 500 }}>{label}</label>
      <input id={id} className={`input${ltr ? " ltr" : ""}`} dir={ltr ? "ltr" : undefined} placeholder={ph} value={f[id]} onChange={set(id)} aria-invalid={touched && invalid} />{touched && invalid && <p className="err">{t("signup.required")}</p>}</div>);
  return (
    <>
      <header className="topbar"><div className="container topbar-in" style={{ gridTemplateColumns: "1fr auto" }}>
        <Link href={`/${locale}`} className="brand" aria-label={t("brand.name")}><Logo /><b>{t("brand.name")}</b></Link>
        <Link className="btn btn-secondary" style={{ minHeight: 40 }} href={`/${locale}/login`}>{t("login.submitBtn")}</Link></div></header>
      <main className="container two" style={{ paddingBlock: 24 }}>
        {done ? <div style={{ display: "grid", gap: 12, maxWidth: 440 }}><h1 className="page-title" style={{ margin: 0, fontSize: 32 }}>{t("signup.pending")}</h1><p role="status" className="alert info">{t("ws.call24")}</p><Link className="btn btn-secondary" style={{ justifySelf: "start" }} href={`/${locale}/login`}>{t("signup.haveAccount")}</Link></div> :
          <form onSubmit={submit} noValidate style={{ display: "grid", gap: 12, maxWidth: 440 }}>
            <h1 className="page-title" style={{ margin: 0, fontSize: 32 }}>{t("ws.signupTitle")}</h1>
            {fld("name", t("signup.bizName"), "Ali Hotel", bad.name)}{fld("owner", t("signup.owner"), t("signup.fullName"), false)}
            {fld("phone", t("login.phoneLabel"), "+92 300 1234567", bad.phone, true)}{fld("cnic", t("signup.cnic"), "00000-0000000-0", bad.cnic, true)}
            {fld("type", t("ws.bizType"), "", false)}{fld("address", t("ws.addrPin"), "", bad.address)}
            <button className="btn btn-primary" style={{ justifySelf: "start" }}>{t("signup.submit")}</button><p className="muted" style={{ fontSize: 13 }}>{t("ws.call24")}</p></form>}
        <div className="hero-img" role="img" aria-label="" />
      </main>
    </>
  );
}
