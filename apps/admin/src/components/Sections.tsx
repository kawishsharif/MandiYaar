"use client";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { admin, type Row } from "@mandiyaar/shared";
import { Dialog } from "./ui";

const rs = (n: number) => `Rs ${Number(n).toLocaleString("en-US")}`;
const tones: Record<string, [string, string, string]> = {
  Active: ["success-soft", "success-strong", "✓"], Delivered: ["success-soft", "success-strong", "✓"], Verified: ["success-soft", "success-strong", "✓"], Bought: ["success-soft", "success-strong", "✓"], Confirmed: ["success-soft", "success-strong", "✓"],
  Pending: ["warning-soft", "warning-strong", "⌛"], Short: ["warning-soft", "warning-strong", "⚠"], Out: ["warning-soft", "warning-strong", "→"],
  Placed: ["disabled-bg", "text", "▤"], Blocked: ["danger-soft", "danger", "⛔"], Cancelled: ["danger-soft", "danger", "✕"],
};
const Pill = ({ s }: { s: string }) => { const t = tones[s] ?? ["disabled-bg", "text-muted", ""]; return <span className="pill" style={{ background: `var(--color-${t[0]})`, color: `var(--color-${t[1]})` }}>{t[2]} {s}</span>; };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace("outForDelivery", "Out");
const Chips = ({ items, value, onChange }: { items: string[]; value: string; onChange: (v: string) => void }) => <div className="row" role="group">{items.map((i) => <button key={i} className="chip" aria-pressed={value === i} onClick={() => onChange(i)}>{i}</button>)}</div>;
const Export = () => <div className="row"><button className="btn btn-sm">Export Excel</button><button className="btn btn-sm">Export PDF</button></div>;
const Err = ({ retry }: { retry: () => void }) => <div className="card" style={{ padding: 24 }}><p>Could not load. Please try again.</p><button className="btn btn-primary" onClick={retry}>Retry</button></div>;

function useRows(t: string) {
  const [rows, setRows] = useState<Row[]>(); const [err, setErr] = useState(false);
  const load = useCallback(() => { setErr(false); admin.list(t).then(setRows).catch(() => setErr(true)); }, [t]); useEffect(load, [load]);
  return { rows, err, load };
}
const Bar = ({ pct }: { pct: number }) => <div className="bar" style={{ width: 70 }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.min(100, pct)}%`, background: pct >= 80 ? "var(--color-danger)" : undefined }} /></div>;

// A6 Clients + A7 profile.
export function Clients() {
  const { rows, err, load } = useRows("clients"); const ap = useRows("approvals"); const [f, setF] = useState("All"); const [open, setOpen] = useState<string>();
  if (err || ap.err) return <Err retry={() => { load(); ap.load(); }} />;
  if (!rows || !ap.rows) return <div className="skel" style={{ height: 240 }} />;
  const st = (r: Row) => (r.blocked ? "Blocked" : "Active");
  const list: Row[] = [...rows.slice(0, 12), ...ap.rows.filter((a) => a.status === "pending" && (a.role === "business" || a.role === "household")).map((a) => ({ id: a.id, name: String(a.name), type: "", area: "", balance: 0, limit: 0, blocked: false, pending: true }) as Row)];
  const shown = list.filter((r) => f === "All" || (f === "Pending" ? r.pending : !r.pending && st(r) === f));
  const cur = rows.find((r) => r.id === open);
  if (cur) return <Profile row={cur} back={() => { setOpen(undefined); load(); }} />;
  return <><div className="row" style={{ justifyContent: "space-between" }}><Chips items={["All", "Pending", "Active", "Blocked"]} value={f} onChange={setF} /><Export /></div>
    <div className="card table-wrap"><table className="tbl"><thead><tr><th>Client</th><th>Status</th><th>Tier</th><th>Cycle</th><th>Balance</th><th>Credit used</th><th>Action</th></tr></thead>
      <tbody>{shown.map((r) => { const pend = !!r.pending; const lim = Number(r.limit); const pct = lim ? (Number(r.balance) / lim) * 100 : 0; return <tr key={r.id}><td>{String(r.name)}</td><td><Pill s={pend ? "Pending" : st(r)} /></td><td>{pend ? "—" : cap(String(r.type))}</td><td>{pend ? "—" : r.type === "household" ? "Daily" : "Weekly"}</td><td>{pend ? "—" : rs(Number(r.balance))}</td><td><Bar pct={pct} /></td>
        <td>{pend ? <span className="row"><button className="link" onClick={async () => { await admin.act("approvals", [r.id], "approve"); ap.load(); }}>Approve</button> · <button className="link" onClick={async () => { await admin.act("approvals", [r.id], "reject", "Not eligible"); ap.load(); }}>Reject</button></span> : <button className="link" onClick={() => setOpen(r.id)}>Open</button>}</td></tr>; })}</tbody></table>
      {shown.length === 0 && <p style={{ padding: 16 }}>Nothing here yet.</p>}</div></>;
}

function Profile({ row, back }: { row: Row; back: () => void }) {
  const [tab, setTab] = useState("Details"); const [bot, setBot] = useState(true); const [lim, setLim] = useState(String(row.limit || 40000)); const [msg, setMsg] = useState(""); const [ask, setAsk] = useState(false); const [blocked, setBlocked] = useState(!!row.blocked);
  const pct = Number(lim) ? Math.round((Number(row.balance) / Number(lim)) * 100) : 0;
  const Fld = ({ l, children }: { l: string; children: ReactNode }) => <div className="field"><label>{l}</label>{children}</div>;
  return <><div className="row"><button className="btn btn-sm" onClick={back}>← Clients</button><b style={{ fontSize: 20 }}>{String(row.name)}</b></div>
    <div className="row" role="tablist">{["Details", "Orders", "Khata", "Payments", "Complaints"].map((t) => <button key={t} role="tab" aria-selected={tab === t} className="chip" aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}</div>
    {msg && <p className="alert info" role="status">{msg}</p>}
    {tab !== "Details" ? <div className="card" style={{ padding: 16 }}><p>{tab} for {String(row.name)} appear here from the backend.</p></div> :
      <div className="two">
        <div className="card" style={{ padding: 16, display: "grid", gap: 10 }}><b style={{ fontSize: 20 }}>Business</b>
          <Fld l="Owner"><input className="input" defaultValue="Imran" /></Fld><Fld l="Phone"><input className="input" defaultValue="0300 1234567" /></Fld><Fld l="Address"><input className="input" defaultValue={`${String(row.area)}, Islamabad`} /></Fld>
          <div className="preview" style={{ minHeight: 90 }} role="img" aria-label="Map">Map: client address</div></div>
        <div className="card" style={{ padding: 16, display: "grid", gap: 10, alignContent: "start" }}><b style={{ fontSize: 20 }}>Commercial</b>
          <Fld l="Price tier"><select className="input" defaultValue={String(row.type)}><option value="household">Household</option><option value="business">Business</option><option value="vip">VIP-bulk</option></select></Fld>
          <Fld l="Billing cycle"><select className="input" defaultValue="Weekly"><option>Daily</option><option>Weekly</option></select></Fld>
          <Fld l="Credit limit"><input className="input" inputMode="numeric" value={`Rs ${Number(lim || 0).toLocaleString("en-US")}`} onChange={(e) => setLim(e.target.value.replace(/\D/g, ""))} aria-label="Credit limit" /></Fld>
          <label className="row card" style={{ padding: 10, justifyContent: "space-between" }}>AI order bot for this user<input type="checkbox" role="switch" checked={bot} onChange={(e) => setBot(e.target.checked)} /></label>
          <span>Credit used: {rs(Number(row.balance))}</span><div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.min(100, pct)}%` }} /></div>
          <div className="row"><button className="btn btn-primary" onClick={() => setMsg("Saved.")}>Save</button><button className="btn btn-danger" onClick={() => setAsk(true)}>{blocked ? "Unblock ordering" : "Block ordering"}</button></div></div></div>}
    <Dialog open={ask} title={blocked ? "Unblock this client?" : "Block ordering for this client?"} onClose={() => setAsk(false)}><p style={{ marginBottom: 12 }}>{blocked ? "They can place orders again." : "They will not be able to place orders until you unblock them."}</p>
      <div className="row" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={() => setAsk(false)}>Cancel</button><button className="btn btn-danger" onClick={async () => { await admin.act("clients", [row.id], blocked ? "unblock" : "block"); setBlocked(!blocked); setAsk(false); setMsg(blocked ? "Ordering unblocked." : "Ordering blocked."); }}>{blocked ? "Unblock" : "Block"}</button></div></Dialog></>;
}

// A8 Orders.
export function Orders() {
  const { rows, err, load } = useRows("orders"); const [st, setSt] = useState("All"); const [src, setSrc] = useState("all"); const [ask, setAsk] = useState<"cancel" | "close" | null>(null); const [target, setTarget] = useState<string>(); const [msg, setMsg] = useState("");
  if (err) return <Err retry={load} />; if (!rows) return <div className="skel" style={{ height: 240 }} />;
  const list = rows.filter((r) => (st === "All" || cap(String(r.status)) === st) && (src === "all" || r.source === src)).slice(0, 12);
  return <><div className="row" style={{ justifyContent: "space-between" }}><Chips items={["All", "Placed", "Confirmed", "Out", "Delivered"]} value={st} onChange={setSt} /><Export /></div>
    <div className="row"><span className="chip" aria-hidden>Source: {src}</span><Chips items={["all", "App", "Web", "Bot", "Standing"]} value={src} onChange={setSrc} /></div>
    {msg && <p className="alert info" role="status">{msg}</p>}
    <div className="card table-wrap"><table className="tbl"><thead><tr><th>Order</th><th>Client</th><th>Delivery</th><th>Source</th><th>Status</th><th>Total</th><th>Action</th></tr></thead>
      <tbody>{list.map((r) => { const s = cap(String(r.status)); const open = s === "Placed" || s === "Confirmed"; return <tr key={r.id}><td>#{String(r.ref).replace("ORD-", "")}</td><td>{String(r.client)}</td><td>{String(r.delivery)}</td><td>{String(r.source)}</td><td><Pill s={s} /></td><td>{rs(Number(r.total))}</td>
        <td>{open ? <span><button className="link">Edit</button> · <button className="link" onClick={() => { setTarget(r.id); setAsk("cancel"); }}>Cancel</button></span> : <button className="link">Open</button>}</td></tr>; })}</tbody></table>{list.length === 0 && <p style={{ padding: 16 }}>Nothing here yet.</p>}</div>
    <div><button className="btn btn-primary" onClick={() => setAsk("close")}>Close day at cutoff</button></div>
    <Dialog open={!!ask} title={ask === "cancel" ? "Cancel this order?" : "Close the day at cutoff?"} onClose={() => setAsk(null)}><p style={{ marginBottom: 12 }}>{ask === "cancel" ? "The client is told the order was cancelled." : "Placed orders are confirmed and no more can be added for today."}</p>
      <div className="row" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={() => setAsk(null)}>Back</button><button className={`btn ${ask === "cancel" ? "btn-danger" : "btn-primary"}`} onClick={async () => { if (ask === "cancel" && target) await admin.act("orders", [target], "cancel"); else await admin.act("orders", rows.map((r) => r.id), "closeDay"); setMsg(ask === "cancel" ? "Order cancelled." : "Day closed."); setAsk(null); load(); }}>{ask === "cancel" ? "Cancel order" : "Close day"}</button></div></Dialog></>;
}

// A9 Buying plan.
export function BuyingPlan() {
  const { rows, err, load } = useRows("buying-plan"); const [pick, setPick] = useState<Record<string, string>>({}); const [msg, setMsg] = useState("");
  if (err) return <Err retry={load} />; if (!rows) return <div className="skel" style={{ height: 240 }} />;
  const short = rows.find((r) => r.status === "short");
  return <>{short && <p className="note warn">⚠ Short supply: {String(short.item)} {String(short.bought)} of {String(short.needed)} {String(short.unit)} available. Adjust affected orders.</p>}
    {msg && <p className="alert info" role="status">{msg}</p>}
    <div className="card table-wrap"><table className="tbl"><thead><tr><th>Item</th><th>Needed</th><th>Mandi person</th><th>Bought</th><th>Amount</th><th>Status</th></tr></thead>
      <tbody>{rows.slice(0, 5).map((r) => <tr key={r.id}><td>{String(r.item)}</td><td>{String(r.needed)} {String(r.unit)}</td>
        <td><select className="input" style={{ minHeight: 32, width: 110 }} aria-label={`Mandi person for ${r.item}`} value={pick[r.id] ?? String(r.assigned)} onChange={(e) => setPick({ ...pick, [r.id]: e.target.value })}>{["Rafiq", "Akram"].map((p) => <option key={p}>{p}</option>)}</select></td>
        <td>{Number(r.bought) ? `${r.bought} ${r.unit}` : "—"}</td><td>{Number(r.amount) ? rs(Number(r.amount)) : "—"}</td><td><Pill s={cap(String(r.status))} /></td></tr>)}</tbody></table></div>
    <div><button className="btn btn-primary" onClick={async () => { for (const [id, p] of Object.entries(pick)) await admin.act("buying-plan", [id], `assign:${p}`); setPick({}); setMsg("Assignments saved."); load(); }}>Save assignments</button></div></>;
}

// A11 Dispatch (drag-free: tap an unassigned order, then a driver; Sort stops orders by area).
export function Dispatch() {
  const { rows: orders, err, load } = useRows("orders"); const [drv, setDrv] = useState<{ Asif: string[]; Bilal: string[] }>({ Asif: ["Margalla Caterers · F-10", "Hill View · F-8"], Bilal: [] }); const [un, setUn] = useState(["F-7 · Ali Hotel · 32 kg", "G-9 · Shabana Juice · 18 kg", "Saddar · Cafe Daman · 22 kg"]); const [sel, setSel] = useState<string>(); const [msg, setMsg] = useState(""); const [ask, setAsk] = useState(false);
  if (err) return <Err retry={load} />; if (!orders) return <div className="skel" style={{ height: 240 }} />;
  const give = (d: "Asif" | "Bilal") => { if (!sel) return; setDrv({ ...drv, [d]: [...drv[d], sel] }); setUn(un.filter((u) => u !== sel)); setSel(undefined); };
  const pickups = { Asif: "Rafiq, Akram", Bilal: "Akram" };
  return <>{msg && <p className="alert info" role="status">{msg}</p>}
    <div className="three"><div className="card" style={{ padding: 16, display: "grid", gap: 8, alignContent: "start" }}><b style={{ fontSize: 20 }}>Unassigned orders</b>
      {un.length === 0 && <p style={{ color: "var(--color-text-muted)" }}>Everything is assigned.</p>}
      {un.map((u) => <button key={u} className="chip" style={{ textAlign: "start", minHeight: 36 }} aria-pressed={sel === u} onClick={() => setSel(sel === u ? undefined : u)}>▤ {u}</button>)}</div>
      {(["Asif", "Bilal"] as const).map((d) => <div key={d} className="card" style={{ padding: 16, display: "grid", gap: 8, alignContent: "start" }}><b style={{ fontSize: 20 }}>Driver: {d}</b>
        <div className="field"><label>Pickup points</label><select className="input" defaultValue={pickups[d]}><option>Rafiq, Akram</option><option>Akram</option><option>Rafiq</option></select></div>
        {drv[d].length === 0 && <p className="note">ⓘ Select an order, then tap Add here</p>}
        {drv[d].map((s, i) => <p key={s} className="note ok">🚚 {i + 1} · {s}</p>)}
        <div className="row"><button className="btn btn-sm" disabled={!sel} onClick={() => give(d)}>Add selected order</button><button className="btn btn-sm" onClick={() => setDrv({ ...drv, [d]: [...drv[d]].sort() })}>Sort stops</button></div></div>)}</div>
    <div><button className="btn btn-primary" disabled={un.length > 0} onClick={() => setAsk(true)}>Confirm dispatch</button>{un.length > 0 && <span style={{ marginInlineStart: 12, color: "var(--color-text-muted)" }}>Assign every order first.</span>}</div>
    <Dialog open={ask} title="Confirm dispatch?" onClose={() => setAsk(false)}><p style={{ marginBottom: 12 }}>Drivers see their stops straight away.</p><div className="row" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={() => setAsk(false)}>Back</button><button className="btn btn-primary" onClick={() => { setAsk(false); setMsg("Dispatch confirmed."); }}>Confirm</button></div></Dialog></>;
}

// A16 Users and approvals.
export function Users() {
  const { rows, err, load } = useRows("approvals"); const cl = useRows("clients"); const [tab, setTab] = useState("Drivers"); const [msg, setMsg] = useState("");
  if (err) return <Err retry={load} />; if (!rows) return <div className="skel" style={{ height: 240 }} />;
  const role = tab === "Drivers" ? "driver" : tab === "Mandi persons" ? "mandi" : "";
  const list = role ? rows.filter((r) => r.role === role) : [];
  const act = async (id: string, a: string, m: string) => { await admin.act("approvals", [id], a, a === "reject" ? "Not eligible" : undefined); setMsg(m); load(); };
  return <><Chips items={["Drivers", "Mandi persons", "Clients"]} value={tab} onChange={setTab} />{msg && <p className="alert info" role="status">{msg}</p>}
    {tab === "Clients" ? <div className="card" style={{ padding: 16 }}><p>Client accounts are managed in <a href="/clients" style={{ color: "var(--color-primary)" }}>Clients</a> ({cl.rows?.length ?? "…"} accounts).</p></div> :
      <div className="card table-wrap"><table className="tbl"><thead><tr><th>Name</th><th>Role</th><th>CNIC</th><th>Vehicle</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>{list.map((r) => { const p = r.status === "pending"; return <tr key={r.id}><td>{String(r.name)}</td><td>{r.role === "driver" ? "Driver" : "Mandi person"}</td><td>{String(r.cnic)}</td><td>{String(r.vehicle)}</td><td><Pill s={p ? "Pending" : r.status === "approved" ? "Verified" : "Blocked"} /></td>
          <td>{p ? <span><button className="link" onClick={() => act(r.id, "approve", "Approved.")}>Approve</button> · <button className="link" onClick={() => act(r.id, "reject", "Rejected.")}>Reject</button></span> : <button className="link" onClick={() => setMsg(`PIN reset for ${r.name}. Give the new PIN by phone.`)}>Reset PIN</button>}</td></tr>; })}</tbody></table>
        {list.length === 0 && <p style={{ padding: 16 }}>Nothing here yet.</p>}</div>}</>;
}
