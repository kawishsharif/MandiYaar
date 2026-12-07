"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { canAccess, menuFor } from "@mandiyaar/shared";
import { TooSmall } from "@/components/ui";
import { signOut, useStaff } from "@/lib/session";

/** Side nav items depend on staff role (Super admin / Accounts / Dispatcher / Support). Hidden items are also blocked by direct URL here; the backend must still check. */
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  const s = useStaff(); const router = useRouter(); const { section } = useParams<{ section?: string }>(); const [collapsed, setCollapsed] = useState(false);
  useEffect(() => { if (s === null) router.replace("/"); else if (s && section && !canAccess(s.role, section)) router.replace("/dashboard"); }, [s, section, router]);
  if (!s) return <main style={{ padding: 32 }}>Loading…</main>;
  const toggleTheme = () => { const r = document.documentElement; const cur = r.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); const n = cur === "dark" ? "light" : "dark"; r.dataset.theme = n; try { localStorage.setItem("theme", n); } catch {} };
  return (<><TooSmall /><div className="shell">
    <nav className={`side${collapsed ? " collapsed" : ""}`} aria-label="Admin">
      <div className="row" style={{ justifyContent: "space-between", padding: "4px 8px 12px" }}><b className="lbl" style={{ fontSize: 18 }}>MandiYaar</b><button className="btn btn-sm" aria-label={collapsed ? "Expand menu" : "Collapse menu"} onClick={() => setCollapsed(!collapsed)}>{collapsed ? "»" : "«"}</button></div>
      {menuFor(s.role).map((m) => <Link key={m.id} href={`/${m.id}`} className="nav-item" aria-current={section === m.id ? "page" : undefined} title={m.label}><span className="code">{m.code}</span><span className="lbl">{m.label}</span></Link>)}
      <div style={{ flex: 1 }} />
      <div className="lbl" style={{ padding: 8, color: "var(--color-text-muted)", fontSize: 13 }}>{s.name}<br />{s.role}</div>
      <button className="btn btn-sm" onClick={toggleTheme}>Theme</button>
      <button className="btn btn-sm" style={{ marginTop: 6 }} onClick={() => { signOut(); router.replace("/"); }}>Log out</button>
    </nav><div className="main">{children}</div></div></>);
}
