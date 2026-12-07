"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Row } from "@mandiyaar/shared";

// Admin panel is desktop only (min 1280); below that show a message (guide 3.4).
export const TooSmall = () => <div className="too-small" role="alert"><div><h1 style={{ fontSize: 24, fontWeight: 700 }}>Please use a computer</h1><p style={{ color: "var(--color-text-muted)", marginTop: 8 }}>The admin panel needs a screen at least 1280 px wide.</p></div></div>;

/** Native <dialog>: traps focus, closes with Esc. Used for P1-P8. */
export function Dialog({ open, title, children, onClose }: { open: boolean; title: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return <dialog ref={ref} aria-labelledby="dlg-title" onClose={onClose}><h2 id="dlg-title" style={{ fontSize: 20, fontWeight: 600, marginBottom: 12 }}>{title}</h2>{open && children}</dialog>;
}

export interface Col { key: string; label: string; money?: boolean; pill?: boolean }
export interface RowAction { id: string; label: string; danger?: boolean; confirmTitle: string; confirmBody: (n: number) => string; reason?: boolean; show?: (r: Row) => boolean }
const tone: Record<string, [string, string]> = { pending: ["warning-soft", "warning-strong"], open: ["warning-soft", "warning-strong"], verified: ["success-soft", "success-strong"], approved: ["success-soft", "success-strong"], delivered: ["success-soft", "success-strong"], rejected: ["danger-soft", "danger"], placed: ["primary-soft", "primary"], confirmed: ["primary-soft", "primary"], outForDelivery: ["warning-soft", "warning-strong"] };

/** Admin table: sort, filter, paginate, bulk select, and Loading / Empty / Error states for every table (S, P8). */
export function DataTable({ rows, cols, loading, error, onRetry, actions = [], bulk = [], onAction, pageSize = 10, filterable = true }: {
  rows?: Row[]; cols: Col[]; loading: boolean; error: boolean; onRetry: () => void; actions?: RowAction[]; bulk?: RowAction[]; onAction: (a: RowAction, ids: string[], reason?: string) => Promise<void>; pageSize?: number; filterable?: boolean }) {
  const [sort, setSort] = useState<{ k: string; dir: 1 | -1 } | null>(null); const [q, setQ] = useState(""); const [page, setPage] = useState(0); const [sel, setSel] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState<{ a: RowAction; ids: string[] } | null>(null); const [reason, setReason] = useState(""); const [busy, setBusy] = useState(false); const [saveErr, setSaveErr] = useState(false);
  const view = useMemo(() => { let r = rows ?? []; if (q) r = r.filter((x) => Object.values(x).join(" ").toLowerCase().includes(q.toLowerCase())); if (sort) r = [...r].sort((a, b) => (a[sort.k] > b[sort.k] ? 1 : -1) * sort.dir); return r; }, [rows, q, sort]);
  const pages = Math.max(1, Math.ceil(view.length / pageSize)); const cur = Math.min(page, pages - 1); const slice = view.slice(cur * pageSize, (cur + 1) * pageSize);
  const run = async () => { if (!pending) return; setBusy(true); setSaveErr(false); try { await onAction(pending.a, pending.ids, reason || undefined); setPending(null); setReason(""); setSel(new Set()); } catch { setSaveErr(true); } finally { setBusy(false); } };
  if (loading && !rows) return <div aria-busy="true" aria-label="Loading">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skel" />)}</div>;
  if (error && !rows) return <div className="card" style={{ padding: 32, textAlign: "center", display: "grid", gap: 12, justifyItems: "center" }}><p>Could not load. Please try again.</p><button className="btn btn-primary" onClick={onRetry}>Retry</button></div>;
  return (
    <div className="card">
      <div className="row" style={{ padding: 12, justifyContent: "space-between" }}>
        {filterable ? <input className="input" style={{ maxWidth: 280 }} placeholder="Filter" aria-label="Filter rows" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} /> : <span />}
        <div className="row">{bulk.map((b) => <button key={b.id} className={`btn btn-sm ${b.danger ? "btn-danger" : "btn-primary"}`} disabled={sel.size === 0} onClick={() => setPending({ a: b, ids: [...sel] })}>{b.label}{sel.size ? ` (${sel.size})` : ""}</button>)}</div></div>
      {view.length === 0 ? <p style={{ padding: 32, textAlign: "center", color: "var(--color-text-muted)" }}>Nothing here yet.</p> : <div className="table-wrap"><table>
        <thead><tr>{(bulk.length > 0) && <th><input type="checkbox" aria-label="Select all on page" checked={slice.length > 0 && slice.every((r) => sel.has(r.id))} onChange={(e) => setSel(new Set(e.target.checked ? [...sel, ...slice.map((r) => r.id)] : [...sel].filter((id) => !slice.some((r) => r.id === id))))} /></th>}
          {cols.map((c) => <th key={c.key} aria-sort={sort?.k === c.key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}><button onClick={() => setSort(sort?.k === c.key ? { k: c.key, dir: sort.dir === 1 ? -1 : 1 } : { k: c.key, dir: 1 })}>{c.label}{sort?.k === c.key ? (sort.dir === 1 ? " ↑" : " ↓") : ""}</button></th>)}{actions.length > 0 && <th><span className="code">Actions</span></th>}</tr></thead>
        <tbody>{slice.map((r) => <tr key={r.id} aria-selected={sel.has(r.id)}>
          {bulk.length > 0 && <td><input type="checkbox" aria-label={`Select ${r.id}`} checked={sel.has(r.id)} onChange={(e) => setSel((s) => { const n = new Set(s); if (e.target.checked) n.add(r.id); else n.delete(r.id); return n; })} /></td>}
          {cols.map((c) => { const v = r[c.key]; const t = c.pill ? tone[String(v)] ?? ["disabled-bg", "text-muted"] : null; return <td key={c.key}>{t ? <span className="pill" style={{ background: `var(--color-${t[0]})`, color: `var(--color-${t[1]})` }}>{String(v)}</span> : c.money ? `Rs ${Number(v).toLocaleString("en-US")}` : typeof v === "boolean" ? (v ? "Yes" : "No") : String(v)}</td>; })}
          {actions.length > 0 && <td><div className="row">{actions.filter((a) => !a.show || a.show(r)).map((a) => <button key={a.id} className={`btn btn-sm ${a.danger ? "btn-danger" : ""}`} onClick={() => setPending({ a, ids: [r.id] })}>{a.label}</button>)}</div></td>}</tr>)}</tbody></table></div>}
      <div className="row" style={{ padding: 12, justifyContent: "space-between" }}><span style={{ color: "var(--color-text-muted)" }}>{view.length} rows</span>
        <div className="row"><button className="btn btn-sm" disabled={cur === 0} onClick={() => setPage(cur - 1)}>Previous</button><span>{cur + 1} / {pages}</span><button className="btn btn-sm" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)}>Next</button></div></div>
      <Dialog open={!!pending} title={pending?.a.confirmTitle ?? ""} onClose={() => { setPending(null); setSaveErr(false); }}>
        <p style={{ marginBottom: 12 }}>{pending?.a.confirmBody(pending.ids.length)}</p>
        {pending?.a.reason && <div className="field" style={{ marginBottom: 12 }}><label htmlFor="rsn">Reason (the client will see this)</label><input id="rsn" className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></div>}
        {saveErr && <p className="alert" role="alert" style={{ marginBottom: 12 }}>Could not save. Nothing was changed. Please try again.</p>}
        <div className="row" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={() => setPending(null)}>Cancel</button>
          <button className={`btn ${pending?.a.danger ? "btn-danger" : "btn-primary"}`} disabled={busy || (!!pending?.a.reason && !reason.trim())} aria-busy={busy} onClick={run}>{busy ? "Saving…" : saveErr ? "Retry" : pending?.a.label}</button></div></Dialog>
    </div>
  );
}
