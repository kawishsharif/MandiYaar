"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { admin, adminMenu, NetworkError, type Row } from "@mandiyaar/shared";
import { DataTable, type Col, type RowAction } from "./ui";

const A = (id: string, label: string, o: Partial<RowAction> = {}): RowAction => ({ id, label, confirmTitle: label, confirmBody: (n) => `${label} for ${n} item${n === 1 ? "" : "s"}?`, ...o });
interface Cfg { cols: Col[]; actions?: RowAction[]; bulk?: RowAction[]; note?: string }
const cfg: Record<string, Cfg> = {
  products: { cols: [{ key: "name", label: "Product" }, { key: "category", label: "Category" }, { key: "units", label: "Units" }, { key: "inStock", label: "In stock" }], note: "Units, step and minimum per product are set here and read by every app." },
  pricing: { cols: [{ key: "product", label: "Product" }, { key: "household", label: "Household", money: true }, { key: "business", label: "Business", money: true }, { key: "vip", label: "VIP-bulk", money: true }, { key: "published", label: "Published today" }],
    bulk: [A("publish", "Publish prices", { confirmTitle: "Publish today's prices?", confirmBody: (n) => `${n} price${n === 1 ? "" : "s"} will go live for every client. Orders already placed keep their locked price.` })] },
  clients: { cols: [{ key: "name", label: "Client" }, { key: "type", label: "Type" }, { key: "area", label: "Area" }, { key: "balance", label: "Khata", money: true }, { key: "limit", label: "Credit limit", money: true }, { key: "blocked", label: "Blocked" }],
    actions: [A("block", "Block", { danger: true, confirmTitle: "Block this client?", confirmBody: () => "They will not be able to place orders until you unblock them.", show: (r) => !r.blocked }), A("resetPin", "Reset PIN", { confirmTitle: "Reset this client's PIN?", confirmBody: () => "A new PIN will be given to the client by phone. The old PIN stops working now." })] },
  orders: { cols: [{ key: "ref", label: "Order" }, { key: "client", label: "Client" }, { key: "total", label: "Total", money: true }, { key: "status", label: "Status", pill: true }] },
  "buying-plan": { cols: [{ key: "item", label: "Item" }, { key: "needed", label: "Needed" }, { key: "unit", label: "Unit" }, { key: "assigned", label: "Mandi person" }], note: "Bulk totals split by item. Mandi persons never see client names." },
  "mandi-cash": { cols: [{ key: "person", label: "Mandi person" }, { key: "given", label: "Cash given", money: true }, { key: "spent", label: "Spent", money: true }, { key: "dayClosed", label: "Day closed" }],
    actions: [A("close", "Close day", { confirmTitle: "Close the day?", confirmBody: () => "Cash and purchases are locked for today. This cannot be undone.", show: (r) => !r.dayClosed })] },
  dispatch: { cols: [{ key: "driver", label: "Driver" }, { key: "vehicle", label: "Vehicle" }, { key: "stops", label: "Stops" }, { key: "done", label: "Done" }, { key: "lat", label: "Lat" }, { key: "lng", label: "Lng" }], note: "Live map: driver GPS is sent to admin only. Map tiles are provided by the map vendor chosen by the team; this table is the data feed." },
  payments: { cols: [{ key: "client", label: "Client" }, { key: "amount", label: "Amount", money: true }, { key: "method", label: "Method" }, { key: "status", label: "Status", pill: true }],
    actions: [A("verify", "Verify", { confirmTitle: "Verify this payment?", confirmBody: () => "The client's khata is credited and they see a verified message.", show: (r) => r.status === "pending" }), A("reject", "Reject", { danger: true, reason: true, confirmTitle: "Reject this payment?", confirmBody: () => "The client is told the payment was rejected, with your reason.", show: (r) => r.status === "pending" })] },
  complaints: { cols: [{ key: "client", label: "Client" }, { key: "order", label: "Order" }, { key: "note", label: "Note" }, { key: "amount", label: "Amount", money: true }, { key: "status", label: "Status", pill: true }],
    actions: [A("approve", "Approve", { confirmTitle: "Approve this complaint?", confirmBody: () => "The amount is credited to the client's khata.", show: (r) => r.status === "open" }), A("reject", "Reject", { danger: true, reason: true, show: (r) => r.status === "open" })] },
  stock: { cols: [{ key: "item", label: "Item" }, { key: "bought", label: "Bought" }, { key: "delivered", label: "Delivered" }, { key: "wastage", label: "Wastage" }] },
  approvals: { cols: [{ key: "name", label: "Applicant" }, { key: "phone", label: "Phone" }, { key: "role", label: "Role" }, { key: "status", label: "Status", pill: true }],
    actions: [A("approve", "Approve", { confirmTitle: "Approve this account?", confirmBody: () => "The person can sign in right away.", show: (r) => r.status === "pending" }), A("reject", "Reject", { danger: true, reason: true, confirmTitle: "Reject this sign-up?", confirmBody: () => "The person sees the status and your reason when they sign in.", show: (r) => r.status === "pending" })] },
  staff: { cols: [{ key: "name", label: "Name" }, { key: "role", label: "Role" }, { key: "active", label: "Active" }] },
  "ai-logs": { cols: [{ key: "user", label: "User" }, { key: "input", label: "Input" }, { key: "result", label: "Result" }, { key: "confirmed", label: "Confirmed by user" }], note: "The bot only makes a draft. The user always confirms." },
  reports: { cols: [{ key: "report", label: "Report" }, { key: "period", label: "Period" }, { key: "value", label: "Value" }] },
  "payment-accounts": { cols: [{ key: "type", label: "Type" }, { key: "title", label: "Account title" }, { key: "number", label: "Number" }, { key: "shown", label: "Shown to clients" }], note: "Easypaisa and bank accounts shown to clients when they pay." },
};

export function SectionPage({ section }: { section: string }) {
  const meta = adminMenu.find((m) => m.id === section);
  if (!meta) return <p>Not found.</p>;
  return (<><div><span className="code">{meta.code}</span><h1 style={{ fontSize: 24, fontWeight: 700 }}>{meta.label}</h1></div>
    {section === "dashboard" ? <Dashboard /> : section === "settings" ? <Settings /> : section === "ai-settings" ? <AiSettings /> : <Table section={section} />}</>);
}

function Table({ section }: { section: string }) {
  const c = cfg[section]; const [rows, setRows] = useState<Row[]>(); const [loading, setLoading] = useState(true); const [error, setError] = useState(false); const [toast, setToast] = useState("");
  const alive = useRef(true);
  const load = useCallback(async () => { setLoading(true); try { const r = await admin.list(section); if (alive.current) { setRows(r); setError(false); } } catch { if (alive.current) setError(true); } finally { if (alive.current) setLoading(false); } }, [section]);
  useEffect(() => { alive.current = true; setRows(undefined); void load(); return () => { alive.current = false; }; }, [load]);
  if (!c) return null;
  return (<>{c.note && <p style={{ color: "var(--color-text-muted)" }}>{c.note}</p>}
    <DataTable rows={rows} cols={c.cols} loading={loading} error={error} onRetry={load} actions={c.actions} bulk={c.bulk}
      onAction={async (a, ids, reason) => { await admin.act(section, ids, a.id, reason); setToast(`${a.label}: done`); await load(); }} />
    {toast && <p className="alert info" role="status" onAnimationEnd={() => setToast("")}>{toast}</p>}</>);
}

function Dashboard() {
  const [s, setS] = useState<Awaited<ReturnType<typeof admin.stats>>>(); const [err, setErr] = useState(false);
  const load = () => { setErr(false); admin.stats().then(setS).catch((e) => setErr(e instanceof NetworkError || true)); };
  useEffect(load, []);
  if (err) return <div className="card" style={{ padding: 24 }}><p>Could not load. Please try again.</p><button className="btn btn-primary" onClick={load}>Retry</button></div>;
  if (!s) return <div className="kpis">{[0, 1, 2, 3].map((i) => <div key={i} className="skel" style={{ height: 96 }} />)}</div>;
  return <div className="kpis">{([["Orders today", s.ordersToday], ["Payments to check", s.pendingPayments], ["Sign-ups waiting", s.pendingApprovals], ["Open complaints", s.openComplaints]] as const).map(([l, v]) => <div key={l} className="card kpi"><span style={{ color: "var(--color-text-muted)" }}>{l}</span><b>{v}</b></div>)}</div>;
}

// A25 Settings (cutoff, support number, household minimum). Save failure shows P8 and keeps the form.
function Settings() {
  const [v, setV] = useState<Record<string, string | number>>(); const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  useEffect(() => { admin.getSettings().then(setV); }, []);
  if (!v) return <div className="skel" style={{ height: 200 }} />;
  const f = (k: string, label: string, num?: boolean) => <div className="field"><label htmlFor={k}>{label}</label><input id={k} className="input" value={v[k]} inputMode={num ? "numeric" : undefined} onChange={(e) => { setState("idle"); setV({ ...v, [k]: num ? Number(e.target.value.replace(/\D/g, "")) : e.target.value }); }} /></div>;
  return <form className="card" style={{ padding: 24, display: "grid", gap: 16, maxWidth: 520 }} onSubmit={async (e) => { e.preventDefault(); setState("saving"); try { await admin.saveSettings(v); setState("saved"); } catch { setState("failed"); } }}>
    {f("cutoffHour", "Order cutoff hour (24h, Pakistan time)", true)}{f("supportPhone", "Support phone number (shown in apps and website)")}{f("householdMinimum", "Household minimum order (Rs)", true)}
    {state === "failed" && <p className="alert" role="alert">Could not save. Your changes are still here. Please try again.</p>}{state === "saved" && <p className="alert info" role="status">Saved.</p>}
    <button className="btn btn-primary" disabled={state === "saving"} aria-busy={state === "saving"}>{state === "saving" ? "Saving…" : state === "failed" ? "Retry" : "Save"}</button></form>;
}

// A18 AI bot settings. The API key is write-only and never shipped to any app or web bundle.
function AiSettings() {
  const [d, setD] = useState<{ provider: string; model: string; keySet: boolean }>(); const [key, setKey] = useState(""); const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  useEffect(() => { admin.getAi().then(setD); }, []);
  if (!d) return <div className="skel" style={{ height: 200 }} />;
  return <form className="card" style={{ padding: 24, display: "grid", gap: 16, maxWidth: 520 }} onSubmit={async (e) => { e.preventDefault(); setState("saving"); try { await admin.saveAi({ provider: d.provider, model: d.model, apiKey: key || undefined }); setKey(""); setD({ ...d, keySet: d.keySet || !!key }); setState("saved"); } catch { setState("failed"); } }}>
    <div className="field"><label htmlFor="prov">Provider</label><input id="prov" className="input" value={d.provider} onChange={(e) => setD({ ...d, provider: e.target.value })} /></div>
    <div className="field"><label htmlFor="mod">Model</label><input id="mod" className="input" value={d.model} onChange={(e) => setD({ ...d, model: e.target.value })} /></div>
    <div className="field"><label htmlFor="key">API key</label><input id="key" className="input" type="password" autoComplete="off" placeholder={d.keySet ? "Saved. Type to replace." : "Not set"} value={key} onChange={(e) => setKey(e.target.value)} /></div>
    <p style={{ color: "var(--color-text-muted)" }}>All AI calls go through our backend. The key is never sent to an app or the website. Turn the bot on or off per user in Users and approvals.</p>
    {state === "failed" && <p className="alert" role="alert">Could not save. Please try again.</p>}{state === "saved" && <p className="alert info" role="status">Saved.</p>}
    <button className="btn btn-primary" disabled={state === "saving"}>{state === "saving" ? "Saving…" : "Save"}</button></form>;
}
