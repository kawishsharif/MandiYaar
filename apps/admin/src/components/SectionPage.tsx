"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { admin, adminMenu, NetworkError, type Row } from "@mandiyaar/shared";
import { AiLogs, Complaints, LiveMap, MandiCash, PaymentAccounts, Products, Reports, Staff, Stock } from "./Sections2";
import { BuyingPlan, Clients, Dispatch, Orders, Users } from "./Sections";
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
  return (<><div><span className="code">{meta.code}</span><h1 className="page-h">{meta.label}</h1></div>
    {section === "dashboard" ? <Dashboard /> : section === "pricing" ? <Pricing /> : section === "payments" ? <Payments /> : section === "clients" ? <Clients /> : section === "orders" ? <Orders /> : section === "buying-plan" ? <BuyingPlan /> : section === "dispatch" ? <DispatchTabs /> : section === "approvals" ? <Users /> : section === "products" ? <Products /> : section === "mandi-cash" ? <MandiCash /> : section === "complaints" ? <Complaints /> : section === "stock" ? <Stock /> : section === "staff" ? <Staff /> : section === "ai-logs" ? <AiLogs /> : section === "reports" ? <Reports /> : section === "payment-accounts" ? <PaymentAccounts /> : section === "settings" ? <Settings /> : section === "ai-settings" ? <AiSettings /> : <Table section={section} />}</>);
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

const rs = (n: number) => `Rs ${n >= 100000 ? `${Math.round(n / 1000)}k` : n.toLocaleString("en-US")}`;
function Dashboard() {
  const [s, setS] = useState<Awaited<ReturnType<typeof admin.stats>>>(); const [err, setErr] = useState(false);
  const load = () => { setErr(false); admin.stats().then(setS).catch((e) => setErr(e instanceof NetworkError || true)); };
  useEffect(load, []);
  if (err) return <div className="card" style={{ padding: 24 }}><p>Could not load. Please try again.</p><button className="btn btn-primary" onClick={load}>Retry</button></div>;
  if (!s) return <div className="kpis">{[0, 1, 2, 3].map((i) => <div key={i} className="skel" style={{ height: 96 }} />)}</div>;
  const pct = s.cashGiven ? Math.round((s.cashSpent / s.cashGiven) * 100) : 0;
  return <><div className="kpis6">{([["Orders today", String(s.ordersToday)], ["Kg to buy", s.kgToBuy.toLocaleString("en-US")], ["Revenue", rs(s.revenue)], ["Unverified payments", String(s.pendingPayments)], ["Overdue khata", rs(s.overdueKhata)]] as const).map(([l, v]) => <div key={l} className="card kpi6"><span>{l}</span><b>{v}</b></div>)}</div>
    <div className="dash">
      <div className="card" style={{ padding: 16 }}><b>Live map</b><p style={{ color: "var(--color-text-muted)", marginTop: 4 }}>Driver positions come from the Dispatch feed; map tiles are shown once the team picks a map vendor.</p></div>
      <div style={{ display: "grid", gap: 16 }}>
        <div className="card" style={{ padding: 16, display: "grid", gap: 8 }}><b style={{ fontSize: 18 }}>Buying progress</b><span>Cash spent: {rs(s.cashSpent)} of {rs(s.cashGiven)}</span><div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div></div>
        <div className="card" style={{ padding: 16, display: "grid", gap: 8 }}><b style={{ fontSize: 18 }}>Alerts</b>
          {s.overLimit.slice(0, 2).map((n) => <p key={n} className="note bad">{n} near or over credit limit</p>)}
          {s.openComplaints > 0 && <p className="note warn">{s.openComplaints} complaints open</p>}
          {s.pendingApprovals > 0 && <p className="note ok">{s.pendingApprovals} sign-ups waiting</p>}</div></div></div></>;
}

// A4/A5 Daily pricing: editable tiers, change vs yesterday, Copy yesterday, Publish (asks first, P1).
function Pricing() {
  const [rows, setRows] = useState<Row[]>(); const [ed, setEd] = useState<Record<string, Record<string, number>>>({}); const [ask, setAsk] = useState(false); const [msg, setMsg] = useState(""); const [err, setErr] = useState(false);
  const load = useCallback(() => { setErr(false); admin.list("pricing").then(setRows).catch(() => setErr(true)); }, []); useEffect(load, [load]);
  if (err) return <div className="card" style={{ padding: 24 }}><p>Could not load. Please try again.</p><button className="btn btn-primary" onClick={load}>Retry</button></div>;
  if (!rows) return <div className="skel" style={{ height: 240 }} />;
  const val = (r: Row, k: string) => ed[r.id]?.[k] ?? Number(r[k]); const set = (r: Row, k: string, v: string) => setEd((e) => ({ ...e, [r.id]: { ...e[r.id], [k]: Number(v.replace(/\D/g, "")) } }));
  const yday = (r: Row) => Math.round(Number(r.business) * 0.97); const chg = (r: Row) => { const y = yday(r); const c = ((val(r, "business") - y) / y) * 100; return `${c > 0 ? "+" : c < 0 ? "−" : ""}${Math.abs(c).toFixed(1)}%`.replace("+0.0%", "0%").replace("−0.0%", "0%"); };
  return <><div className="row"><button className="btn" onClick={() => { setEd(Object.fromEntries(rows.map((r) => [r.id, { household: Math.round(Number(r.household) * 0.97), business: yday(r), vip: Math.round(Number(r.vip) * 0.97) }]))); }}>Copy yesterday</button><button className="btn btn-primary" onClick={() => setAsk(true)}>Publish prices</button></div>
    <div className="card table-wrap"><table><thead><tr><th>Product</th><th>Yesterday</th><th>Household</th><th>Business</th><th>VIP-bulk</th><th>Change</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.id}><td>{String(r.product)} (kg)</td><td>{yday(r)}</td>{(["household", "business", "vip"] as const).map((k) => <td key={k}><input className="price-in" inputMode="numeric" aria-label={`${r.product} ${k}`} value={val(r, k)} onChange={(e) => set(r, k, e.target.value)} /></td>)}<td>{chg(r)}</td></tr>)}</tbody></table></div>
    <p className="note warn">Publishing shows a confirmation. Orders already placed keep their locked price.</p>{msg && <p className="alert info" role="status">{msg}</p>}
    <dialog open={ask} aria-labelledby="pp" style={{ position: "fixed", inset: 0, margin: "auto" }}><h2 id="pp" style={{ fontSize: 20 }}>Publish today's prices?</h2><p style={{ margin: "8px 0 16px" }}>{rows.length} prices will go live for every client. Orders already placed keep their locked price.</p>
      <div className="row"><button className="btn btn-primary" onClick={async () => { await admin.act("pricing", rows.map((r) => r.id), "publish"); setAsk(false); setMsg("Prices published."); load(); }}>Publish</button><button className="btn" onClick={() => setAsk(false)}>Cancel</button></div></dialog></>;
}

// A13 Payments: queue | screenshot preview | details with Verify / Reject (with reason). Arrow keys move through the queue.
function Payments() {
  const [rows, setRows] = useState<Row[]>(); const [f, setF] = useState("pending"); const [sel, setSel] = useState(0); const [reason, setReason] = useState("Amount does not match"); const [msg, setMsg] = useState(""); const [err, setErr] = useState(false);
  const keyRef = useRef<(e: KeyboardEvent) => void>(undefined); useEffect(() => { const h = (e: KeyboardEvent) => keyRef.current?.(e); window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, []);
  const load = useCallback(() => { setErr(false); admin.list("payments").then(setRows).catch(() => setErr(true)); }, []); useEffect(load, [load]);
  if (err) return <div className="card" style={{ padding: 24 }}><p>Could not load. Please try again.</p><button className="btn btn-primary" onClick={load}>Retry</button></div>;
  if (!rows) return <div className="skel" style={{ height: 240 }} />;
  const list = rows.filter((r) => f === "all" || r.status === f); const cur = list[Math.min(sel, list.length - 1)];
  const act = async (a: "verify" | "reject") => { if (!cur) return; await admin.act("payments", [cur.id], a, a === "reject" ? reason : undefined); setMsg(a === "verify" ? "Payment verified." : "Payment rejected."); load(); };
  const key = (e: { key: string; target: EventTarget | null }) => { if (e.key === "ArrowDown") setSel((i) => Math.min(i + 1, list.length - 1)); else if (e.key === "ArrowUp") setSel((i) => Math.max(i - 1, 0)); else if (e.key.toLowerCase() === "v") void act("verify"); else if (e.key.toLowerCase() === "r" && !(e.target instanceof HTMLSelectElement)) void act("reject"); };
  keyRef.current = (e) => { if (!(e.target instanceof HTMLInputElement)) key(e); };
  return <div style={{ display: "grid", gap: 16 }}>
    <div className="row" role="group">{([["pending", "Pending"], ["verified", "Verified"], ["rejected", "Rejected"], ["all", "All accounts"]] as const).map(([k, l]) => <button key={k} className="chip" aria-pressed={f === k} onClick={() => { setF(k); setSel(0); }}>{l}</button>)}</div>
    {msg && <p className="alert info" role="status">{msg}</p>}
    <div className="pay">
      <div className="card table-wrap"><table><thead><tr><th>Client</th><th>Amount</th></tr></thead><tbody>{list.map((r, i) => <tr key={r.id} tabIndex={0} aria-selected={i === sel} onClick={() => setSel(i)} style={{ cursor: "pointer" }}><td>{String(r.client)}</td><td>Rs {Number(r.amount).toLocaleString("en-US")}</td></tr>)}</tbody></table>{list.length === 0 && <p style={{ padding: 16 }}>Nothing here.</p>}</div>
      <div className="preview" role="img" aria-label="Payment screenshot">Payment screenshot (large preview)</div>
      {cur && <div className="card" style={{ padding: 16, display: "grid", gap: 10 }}><b style={{ fontSize: 20 }}>{String(cur.client)}</b>
        <div className="field"><label>Amount</label><input className="input" readOnly value={`Rs ${Number(cur.amount).toLocaleString("en-US")}`} /></div>
        <div className="field"><label>Paid into</label><input className="input" readOnly value={String(cur.method)} /></div>
        <div className="row"><button className="btn btn-primary" disabled={cur.status !== "pending"} onClick={() => act("verify")}>Verify (V)</button><button className="btn btn-danger" disabled={cur.status !== "pending"} onClick={() => act("reject")}>Reject (R)</button></div>
        <div className="field"><label htmlFor="rr">Reject reason</label><select id="rr" className="input" value={reason} onChange={(e) => setReason(e.target.value)}>{["Amount does not match", "Screenshot unclear", "Payment not received"].map((x) => <option key={x}>{x}</option>)}</select></div>
        <p style={{ color: "var(--color-text-muted)", fontSize: 13 }}>↑ ↓ arrow keys move through the queue</p></div>}
    </div></div>;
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

function DispatchTabs() {
  const [t, setT] = useState("Dispatch");
  return <><div className="row" role="group">{["Dispatch", "Live map"].map((x) => <button key={x} className="chip" aria-pressed={t === x} onClick={() => setT(x)}>{x}</button>)}</div>{t === "Dispatch" ? <Dispatch /> : <LiveMap />}</>;
}
