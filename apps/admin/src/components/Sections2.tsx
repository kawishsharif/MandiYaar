"use client";
import { useState, type ReactNode } from "react";
import { Dialog } from "./ui";

const rs = (n: number) => `Rs ${n.toLocaleString("en-US")}`;
const Chips = ({ items, value, onChange }: { items: string[]; value: string; onChange: (v: string) => void }) => <div className="row" role="group">{items.map((i) => <button key={i} className="chip" aria-pressed={value === i} onClick={() => onChange(i)}>{i}</button>)}</div>;
const Export = () => <div className="row"><button className="btn btn-sm">Export Excel</button><button className="btn btn-sm">Export PDF</button></div>;
const Fld = ({ l, children }: { l: string; children: ReactNode }) => <div className="field"><label>{l}</label>{children}</div>;
const Sw = ({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) => <input type="checkbox" role="switch" aria-label={label} checked={on} onChange={(e) => set(e.target.checked)} />;
const Note = ({ m }: { m: string }) => m ? <p className="alert info" role="status">{m}</p> : null;

// A3 / A3b / A3c Products: list + edit panel, add product, remove (asks first).
interface Prod { id: number; en: string; ur: string; cat: string; unit: string; min: number; active: boolean; syn: string }
export function Products() {
  const [list, setList] = useState<Prod[]>([
    { id: 1, en: "Tomato", ur: "ٹماٹر", cat: "Sabzi", unit: "kg", min: 5, active: true, syn: "tamatar, tamater, tomato, ٹماٹر" },
    { id: 2, en: "Onion", ur: "پیاز", cat: "Sabzi", unit: "kg", min: 5, active: true, syn: "pyaz, onion, پیاز" },
    { id: 3, en: "Kinoo", ur: "کینو", cat: "Fruit", unit: "peti", min: 1, active: true, syn: "kinnow, kino" },
    { id: 4, en: "Mint", ur: "پودینہ", cat: "Herbs", unit: "gaddi", min: 2, active: false, syn: "pudina, mint" },
  ]);
  const [f, setF] = useState("All"); const [sel, setSel] = useState<number | null>(1); const [draft, setDraft] = useState<Prod | null>(list[0]); const [ask, setAsk] = useState(false); const [msg, setMsg] = useState("");
  const open = (p: Prod | null) => { setSel(p?.id ?? null); setDraft(p ? { ...p } : { id: Date.now(), en: "", ur: "", cat: "Sabzi", unit: "kg", min: 1, active: true, syn: "" }); };
  const set = <K extends keyof Prod>(k: K, v: Prod[K]) => draft && setDraft({ ...draft, [k]: v });
  const shown = list.filter((p) => f === "All" || p.cat === f); const isNew = draft && !list.some((p) => p.id === draft.id);
  const save = () => { if (!draft || !draft.en.trim()) { setMsg("Enter the English name."); return; } setList(isNew ? [...list, draft] : list.map((p) => (p.id === draft.id ? draft : p))); setSel(draft.id); setMsg("Saved."); };
  return <><div className="row" style={{ justifyContent: "space-between", alignItems: "start" }}><Chips items={["All", "Sabzi", "Fruit", "Herbs"]} value={f} onChange={setF} /><div style={{ display: "grid", gap: 8, justifyItems: "end" }}><Export /><button className="btn btn-primary" onClick={() => open(null)}>+ Add product</button></div></div>
    <Note m={msg} />
    <div className="two" style={{ gridTemplateColumns: "1.5fr 1fr" }}>
      <div className="card table-wrap"><table className="tbl"><thead><tr><th>Photo</th><th>Name</th><th>Category</th><th>Unit</th><th>Min qty</th><th>Active</th></tr></thead>
        <tbody>{shown.map((p) => <tr key={p.id} aria-selected={sel === p.id} tabIndex={0} style={{ cursor: "pointer" }} onClick={() => open(p)} onKeyDown={(e) => e.key === "Enter" && open(p)}><td><span className="thumb" aria-hidden /></td><td>{p.en} / {p.ur}</td><td>{p.cat}</td><td>{p.unit}</td><td>{p.min}</td><td onClick={(e) => e.stopPropagation()}><Sw on={p.active} label={`${p.en} active`} set={(v) => setList(list.map((x) => (x.id === p.id ? { ...x, active: v } : x)))} /></td></tr>)}</tbody></table></div>
      {draft && <div className="card" style={{ padding: 16, display: "grid", gap: 8 }}><b style={{ fontSize: 20 }}>{isNew ? "Add product" : "Edit product"}</b>
        <div className="row"><span className="thumb" style={{ width: 44, height: 44 }} aria-hidden /><button className="btn">Change photo</button></div>
        <Fld l="English name"><input className="input" value={draft.en} onChange={(e) => set("en", e.target.value)} /></Fld>
        <Fld l="Urdu name"><input className="input" dir="rtl" value={draft.ur} onChange={(e) => set("ur", e.target.value)} /></Fld>
        <Fld l="Category"><select className="input" value={draft.cat} onChange={(e) => set("cat", e.target.value)}>{["Sabzi", "Fruit", "Herbs", "Others"].map((c) => <option key={c}>{c}</option>)}</select></Fld>
        <Fld l="Unit"><select className="input" value={draft.unit} onChange={(e) => set("unit", e.target.value)}>{["kg", "peti", "bori", "dozen", "gaddi", "piece"].map((c) => <option key={c}>{c}</option>)}</select></Fld>
        <Fld l="Minimum quantity"><input className="input" inputMode="numeric" value={draft.min} onChange={(e) => set("min", Number(e.target.value.replace(/\D/g, "")))} /></Fld>
        <Fld l="AI bot synonyms"><input className="input" value={draft.syn} onChange={(e) => set("syn", e.target.value)} /></Fld>
        <div className="row"><button className="btn btn-primary" onClick={save}>Save</button><button className="btn" onClick={() => { setDraft(null); setSel(null); }}>Cancel</button>{!isNew && <button className="btn btn-danger" onClick={() => setAsk(true)}>Remove product</button>}</div></div>}</div>
    <Dialog open={ask} title={`Remove ${draft?.en ?? "product"}?`} onClose={() => setAsk(false)}><p style={{ marginBottom: 12 }}>It will disappear from every app. Old orders keep the item.</p>
      <div className="row" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={() => setAsk(false)}>Keep</button><button className="btn btn-danger" onClick={() => { setList(list.filter((p) => p.id !== draft?.id)); setDraft(null); setSel(null); setAsk(false); setMsg("Product removed."); }}>Remove</button></div></Dialog></>;
}

// A10 Mandi cash.
export function MandiCash() {
  const [rows, setRows] = useState([{ n: "Rafiq", given: 50000, spent: 37600, bills: 4 }, { n: "Akram", given: 30000, spent: 28200, bills: 3 }]); const [who, setWho] = useState("Rafiq"); const [amt, setAmt] = useState("20000"); const [note, setNote] = useState("Morning cash"); const [msg, setMsg] = useState(""); const [bill, setBill] = useState<string>();
  return <><Note m={msg} /><div className="two" style={{ gridTemplateColumns: "1.5fr 1fr" }}>
    <div style={{ display: "grid", gap: 16 }}><div className="card table-wrap"><table className="tbl"><thead><tr><th>Mandi person</th><th>Given</th><th>Spent</th><th>Remaining</th><th>Bills</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.n}><td>{r.n}</td><td>{rs(r.given)}</td><td>{rs(r.spent)}</td><td>{rs(r.given - r.spent)}</td><td><button className="link" onClick={() => setBill(r.n)}>{r.bills} photos</button></td></tr>)}</tbody></table></div>
      <div className="preview" role="img" aria-label="Bill photo preview" style={{ minHeight: 160 }}>{bill ? `Bill photos from ${bill}` : "Bill photo preview"}</div></div>
    <div className="card" style={{ padding: 16, display: "grid", gap: 10, alignContent: "start" }}><b style={{ fontSize: 20 }}>Give cash</b>
      <Fld l="Mandi person"><select className="input" value={who} onChange={(e) => setWho(e.target.value)}>{rows.map((r) => <option key={r.n}>{r.n}</option>)}</select></Fld>
      <Fld l="Amount"><input className="input" inputMode="numeric" value={`Rs ${Number(amt || 0).toLocaleString("en-US")}`} onChange={(e) => setAmt(e.target.value.replace(/\D/g, ""))} /></Fld>
      <Fld l="Note"><input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Fld>
      <div><button className="btn btn-primary" disabled={!Number(amt)} onClick={() => { setRows(rows.map((r) => (r.n === who ? { ...r, given: r.given + Number(amt) } : r))); setMsg(`${rs(Number(amt))} recorded for ${who}.`); }}>Record cash</button></div></div></div></>;
}

// A14 Complaints.
export function Complaints() {
  const [open, setOpen] = useState(true); const [credit, setCredit] = useState("450"); const [why, setWhy] = useState(""); const [msg, setMsg] = useState(""); const [err, setErr] = useState("");
  if (!open) return <><Note m={msg} /><div className="card" style={{ padding: 16 }}>No open complaints.</div></>;
  return <><Note m={msg} />{err && <p className="alert" role="alert">{err}</p>}<div className="two" style={{ gridTemplateColumns: "1fr 1fr 0.8fr" }}>
    <div className="preview" role="img" aria-label="Complaint photo 1" style={{ minHeight: 260 }}>Photo 1</div><div className="preview" role="img" aria-label="Complaint photo 2" style={{ minHeight: 260 }}>Photo 2</div>
    <div className="card" style={{ padding: 16, display: "grid", gap: 8 }}><b style={{ fontSize: 20 }}>Ali Hotel · #1042</b>
      <Fld l="Item"><input className="input" readOnly value="Tomato · 20 kg" /></Fld><Fld l="Reason"><input className="input" readOnly value="Rotten" /></Fld>
      <Fld l="Credit amount"><input className="input" inputMode="numeric" value={`Rs ${Number(credit || 0).toLocaleString("en-US")}`} onChange={(e) => setCredit(e.target.value.replace(/\D/g, ""))} /></Fld>
      <div className="row"><button className="btn btn-primary" onClick={() => { setOpen(false); setMsg(`Credit of ${rs(Number(credit))} approved. It is on the client's khata.`); }}>Approve credit</button>
        <button className="btn btn-danger" onClick={() => { if (!why.trim()) { setErr("Add a reason to reject."); return; } setErr(""); setOpen(false); setMsg("Complaint rejected. The client sees your reason."); }}>Reject</button></div>
      <Fld l="Reject reason"><input className="input" placeholder="Required if rejecting" value={why} onChange={(e) => setWhy(e.target.value)} /></Fld></div></div></>;
}

// A15 Stock and wastage.
export function Stock() {
  const [rows, setRows] = useState([{ run: "Tue 8 Dec", d: "Asif", item: "Onion", left: "2 kg", val: 180, as: "Next-day stock" }, { run: "Tue 8 Dec", d: "Bilal", item: "Palak", left: "5 gaddi", val: 150, as: "Wastage" }]); const [msg, setMsg] = useState("");
  return <><Note m={msg} /><div className="card table-wrap"><table className="tbl"><thead><tr><th>Run</th><th>Driver</th><th>Item</th><th>Leftover</th><th>Value</th><th>Record as</th></tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}><td>{r.run}</td><td>{r.d}</td><td>{r.item}</td><td>{r.left}</td><td>{rs(r.val)}</td><td><select className="input" style={{ minHeight: 32, width: 150 }} aria-label={`Record ${r.item} as`} value={r.as} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, as: e.target.value } : x)))}><option>Next-day stock</option><option>Wastage</option></select></td></tr>)}</tbody></table></div>
    <div><button className="btn btn-primary" onClick={() => setMsg("Saved.")}>Save</button></div></>;
}

// A17 Staff and roles.
export function Staff() {
  const [rows, setRows] = useState([{ n: "Ahmad", r: "Super admin", p: "0300 0000001" }, { n: "Sara", r: "Accounts", p: "0300 0000002" }, { n: "Usman", r: "Dispatcher", p: "0300 0000003" }, { n: "Hina", r: "Support", p: "0300 0000004" }]);
  const [form, setForm] = useState<{ i: number; n: string; r: string; p: string } | null>(null); const [msg, setMsg] = useState("");
  return <><Note m={msg} /><div className="card table-wrap"><table className="tbl"><thead><tr><th>Staff</th><th>Role</th><th>Phone</th><th>Action</th></tr></thead>
    <tbody>{rows.map((r, i) => <tr key={r.n}><td>{r.n}</td><td>{r.r}</td><td>{r.p}</td><td><button className="link" onClick={() => setForm({ i, ...r })}>Edit</button>{i > 0 && <> · <button className="link" onClick={() => setMsg(`PIN reset for ${r.n}. Give the new PIN by phone.`)}>Reset PIN</button></>}</td></tr>)}</tbody></table></div>
    <div><button className="btn btn-primary" onClick={() => setForm({ i: -1, n: "", r: "Support", p: "" })}>Add staff</button></div>
    <Dialog open={!!form} title={form && form.i >= 0 ? "Edit staff" : "Add staff"} onClose={() => setForm(null)}>{form && <div style={{ display: "grid", gap: 10 }}>
      <Fld l="Name"><input className="input" value={form.n} onChange={(e) => setForm({ ...form, n: e.target.value })} /></Fld>
      <Fld l="Role"><select className="input" value={form.r} onChange={(e) => setForm({ ...form, r: e.target.value })}>{["Super admin", "Accounts", "Dispatcher", "Support"].map((x) => <option key={x}>{x}</option>)}</select></Fld>
      <Fld l="Phone"><input className="input" inputMode="tel" value={form.p} onChange={(e) => setForm({ ...form, p: e.target.value })} /></Fld>
      <div className="row" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={() => setForm(null)}>Cancel</button><button className="btn btn-primary" disabled={!form.n.trim() || !form.p.trim()} onClick={() => { const v = { n: form.n, r: form.r, p: form.p }; setRows(form.i >= 0 ? rows.map((x, j) => (j === form.i ? v : x)) : [...rows, v]); setForm(null); setMsg("Saved."); }}>Save</button></div></div>}</Dialog></>;
}

// A19 AI logs.
export function AiLogs() {
  const all = [{ u: "Ali Hotel", t: "Voice", tr: "Kal 20 kilo tamatar…", d: "3 items", c: "Yes", cost: 4 }, { u: "Rafiq", t: "Voice", tr: "Tamatar 120 kilo, 9600", d: "Purchase", c: "Yes", cost: 3 }, { u: "Shabana Juice", t: "Photo", tr: "Handwritten list", d: "5 items", c: "No", cost: 6 }];
  const [f, setF] = useState("All"); const rows = all.filter((r) => f === "All" || r.t === f);
  return <><div className="row" style={{ justifyContent: "space-between" }}><Chips items={["All", "Voice", "Text", "Photo"]} value={f} onChange={setF} /><Export /></div>
    <div className="card table-wrap"><table className="tbl"><thead><tr><th>User</th><th>Input</th><th>Transcript</th><th>Draft</th><th>Confirmed</th><th>Cost</th></tr></thead><tbody>{rows.map((r) => <tr key={r.u}><td>{r.u}</td><td>{r.t}</td><td>{r.tr}</td><td>{r.d}</td><td>{r.c}</td><td>{rs(r.cost)}</td></tr>)}</tbody></table>{rows.length === 0 && <p style={{ padding: 16 }}>Nothing here yet.</p>}</div>
    <p style={{ color: "var(--color-text-muted)" }}>The bot only makes a draft. The user always confirms.</p></>;
}

// A20–A23 Reports (one tab each).
const Bars = ({ title, data }: { title: string; data: [string, number][] }) => { const max = Math.max(...data.map((d) => d[1]), 1); return <div className="card" style={{ padding: 16 }}><span style={{ fontSize: 13 }}>{title}</span>
  <div className="row" style={{ alignItems: "end", gap: 24, minHeight: 110, marginTop: 8 }} role="img" aria-label={`${title}: ${data.map((d) => `${d[0]} ${d[1]}`).join(", ")}`}>{data.map(([l, v]) => <div key={l} style={{ display: "grid", justifyItems: "center", gap: 4 }}><i style={{ display: "block", width: 22, height: Math.max(8, (v / max) * 80), background: "var(--color-primary)", borderRadius: "3px 3px 0 0" }} /><span style={{ fontSize: 12 }}>{l}</span></div>)}</div></div>; };
const Tbl = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => <div className="card table-wrap"><table className="tbl"><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>;
const Cr = ({ pct }: { pct: number }) => <div className="bar" style={{ width: 70 }}><i style={{ width: `${pct}%`, background: pct >= 80 ? "var(--color-danger)" : undefined }} /></div>;
export function Reports() {
  const [tab, setTab] = useState("Daily profit"); const [per, setPer] = useState("Today"); const [kh, setKh] = useState("All");
  const days: [string, number][] = [["Wed", 62], ["Thu", 70], ["Fri", 55], ["Sat", 80], ["Sun", 66], ["Mon", 84], ["Tue", 72]];
  return <><Chips items={["Daily profit", "Outstanding khata", "Cash and wastage", "Driver and delivery"]} value={tab} onChange={setTab} />
    {tab === "Outstanding khata" ? <><div className="row" style={{ justifyContent: "space-between" }}><Chips items={["All", "Overdue"]} value={kh} onChange={setKh} /><Export /></div>
      <Bars title="Balance by client, Rs thousand" data={[["Margalla", 48], ["Ali", 18], ["Hill View", 14], ["Shabana", 4]]} />
      <Tbl head={["Client", "Balance", "Cycle", "Last payment", "Days overdue", "Limit used"]} rows={[["Margalla Caterers", rs(48500), "Weekly", "24 Nov", "6", <Cr key="a" pct={100} />], ...(kh === "All" ? [["Ali Hotel", rs(18500), "Weekly", "1 Dec", "0", <Cr key="b" pct={46} />]] : [])]} /></> :
      <><div className="row" style={{ justifyContent: "space-between" }}><Chips items={["Today", "7 days", "30 days"]} value={per} onChange={setPer} /><Export /></div>
        {tab === "Daily profit" && <><Bars title="Gross margin, Rs thousand" data={days} /><Tbl head={["Item", "Kg sold", "Sale value", "Purchase cost", "Wastage", "Margin"]} rows={[["Tomato", "120", rs(21600), rs(9600), "Rs 0", rs(12000)], ["Potato", "60", rs(5400), rs(4200), "Rs 0", rs(1200)]]} /></>}
        {tab === "Cash and wastage" && <><Bars title="Wasted kg per day" data={[["Wed", 40], ["Thu", 25], ["Fri", 62], ["Sat", 20], ["Sun", 36], ["Mon", 50], ["Tue", 14]]} /><Tbl head={["Mandi person", "Given", "Spent", "Remaining", "Leftover kg", "Wasted value"]} rows={[["Rafiq", rs(50000), rs(37600), rs(12400), "7", rs(150)], ["Akram", rs(30000), rs(28200), rs(1800), "3", "Rs 0"]]} /></>}
        {tab === "Driver and delivery" && <><Bars title="On time by 10 am, %" data={[["Asif", 96], ["Bilal", 92]]} /><Tbl head={["Driver", "Stops", "On-time rate", "Issues", "Complaints"]} rows={[["Asif", "54", "96%", "2", "1"], ["Bilal", "41", "92%", "3", "0"]]} /></>}</>}
    <p style={{ color: "var(--color-text-muted)" }}>Sample figures. The backend computes the real numbers.</p></>;
}

// A24 Payment accounts.
export function PaymentAccounts() {
  const [rows, setRows] = useState([{ t: "Easypaisa", title: "MandiYaar", no: "0300 1234567", on: true }, { t: "Bank", title: "MandiYaar", no: "PK00 XXXX 0000 0000", on: true }]); const [form, setForm] = useState<{ i: number; t: string; title: string; no: string; on: boolean } | null>(null);
  return <><div className="card table-wrap"><table className="tbl"><thead><tr><th>Type</th><th>Account title</th><th>Number / IBAN</th><th>Shown to clients</th><th>Action</th></tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}><td>{r.t}</td><td>{r.title}</td><td>{r.no}</td><td><Sw on={r.on} label={`${r.t} shown`} set={(v) => setRows(rows.map((x, j) => (j === i ? { ...x, on: v } : x)))} /></td><td><button className="link" onClick={() => setForm({ i, ...r })}>Edit</button></td></tr>)}</tbody></table></div>
    <div><button className="btn btn-primary" onClick={() => setForm({ i: -1, t: "Easypaisa", title: "", no: "", on: true })}>Add account</button></div>
    <Dialog open={!!form} title={form && form.i >= 0 ? "Edit account" : "Add account"} onClose={() => setForm(null)}>{form && <div style={{ display: "grid", gap: 10 }}>
      <Fld l="Type"><select className="input" value={form.t} onChange={(e) => setForm({ ...form, t: e.target.value })}><option>Easypaisa</option><option>JazzCash</option><option>Bank</option></select></Fld>
      <Fld l="Account title"><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Fld>
      <Fld l="Number / IBAN"><input className="input" value={form.no} onChange={(e) => setForm({ ...form, no: e.target.value })} /></Fld>
      <div className="row" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={() => setForm(null)}>Cancel</button><button className="btn btn-primary" disabled={!form.title.trim() || !form.no.trim()} onClick={() => { const v = { t: form.t, title: form.title, no: form.no, on: form.on }; setRows(form.i >= 0 ? rows.map((x, j) => (j === form.i ? v : x)) : [...rows, v]); setForm(null); }}>Save</button></div></div>}</Dialog></>;
}

// A12 Live map (tiles come from the vendor the team picks; this shows the driver cards and a placeholder map).
export function LiveMap() {
  const d = [{ n: "Asif", next: "Ali Hotel, F-7", done: 4, all: 9 }, { n: "Bilal", next: "Saddar", done: 2, all: 7 }];
  return <div className="two" style={{ gridTemplateColumns: "2.4fr 1fr" }}><div className="preview" role="img" aria-label="Live map placeholder" style={{ minHeight: 360 }}>Map tiles appear once the team picks a map vendor. Drivers: {d.map((x) => `${x.n} → ${x.next}`).join(" · ")}</div>
    <div style={{ display: "grid", gap: 12 }}>{d.map((x) => <div key={x.n} className="card" style={{ padding: 12, display: "grid", gap: 6 }}><b style={{ fontSize: 18 }}>{x.n}</b><span>Next: {x.next}</span><div className="bar" role="progressbar" aria-valuenow={Math.round((x.done / x.all) * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${(x.done / x.all) * 100}%` }} /></div><span style={{ fontSize: 13 }}>{x.done} of {x.all} stops</span></div>)}</div></div>;
}
