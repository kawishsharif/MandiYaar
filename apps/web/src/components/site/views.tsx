"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supportPhone } from "@/lib/config";
import { backend, canEdit, cartTotal, type Category, clampQty, formatDeliveryDate, formatMoney, getCutoff, splitHm, lineTotal, makeT, orderBlockers, overLimit, nearLimit, priceChanged, priceFor, sampleProducts, type Locale, type MessageKey, type Order, type StandingOrder } from "@mandiyaar/shared";
import { cart, useAsync, useCart, useProfile, useServerNow, useSession } from "@/lib/hooks";

type V = { locale: Locale };
const pname = (id: string, l: Locale) => { const p = sampleProducts.find((x) => x.id === id); return p ? (l === "ur" ? p.nameUr : p.nameEn) : id; };
const Skeleton = ({ n = 3 }: { n?: number }) => <div style={{ display: "grid", gap: 12 }} aria-busy="true">{Array.from({ length: n }, (_, i) => <div key={i} className="card" style={{ height: 72, background: "var(--color-disabled-bg)" }} />)}</div>;
const ErrorBox = ({ t, onRetry }: { t: ReturnType<typeof makeT>; onRetry: () => void }) => <div className="card panel" style={{ margin: "32px auto", textAlign: "center" }}><p>{t("state.error")}</p><button className="btn btn-primary" onClick={onRetry}>{t("common.retry")}</button></div>;
const Empty = ({ title, action, href }: { title: string; action?: string; href?: string }) => <div className="card panel" style={{ margin: "32px auto", textAlign: "center" }}><p className="h2" style={{ fontSize: 22 }}>{title}</p>{action && href && <Link className="btn btn-primary" href={href}>{action}</Link>}</div>;
const PillOld = ({ t, s }: { t: ReturnType<typeof makeT>; s: string }) => { const tone: Record<string, [string, string]> = { placed: ["primary-soft", "primary"], confirmed: ["primary-soft", "primary"], outForDelivery: ["warning-soft", "warning-strong"], delivered: ["success-soft", "success-strong"], cancelled: ["disabled-bg", "text-muted"], pending: ["warning-soft", "warning-strong"], verified: ["success-soft", "success-strong"], rejected: ["danger-soft", "danger"] };
  const [bg, fg] = tone[s] ?? tone.placed; return <span style={{ background: `var(--color-${bg})`, color: `var(--color-${fg})`, borderRadius: 999, padding: "2px 10px", fontSize: 13, fontWeight: 600 }}>{t(`status.${s}` as MessageKey)}</span>; };

const TONE: Record<string, [string, string]> = { placed: ["primary-soft", "primary"], confirmed: ["primary-soft", "primary"], outForDelivery: ["warning-soft", "warning-strong"], delivered: ["success-soft", "success-strong"], cancelled: ["disabled-bg", "text-muted"], pending: ["warning-soft", "warning-strong"], verified: ["success-soft", "success-strong"], rejected: ["danger-soft", "danger"] };
const Pill = ({ t, s }: { t: ReturnType<typeof makeT>; s: string }) => { const [bg, fg] = TONE[s] ?? TONE.placed; return <span className="pillx" style={{ background: `var(--color-${bg})`, color: `var(--color-${fg})` }}>{t(`status.${s}` as MessageKey)}</span>; };
const Thumb = () => <span className="thumb" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2"><path d="M5 19c0-8 5-13 14-13 0 9-5 14-13 14z" /></svg></span>;
const day = (iso: string, l: Locale) => formatDeliveryDate(new Date(iso), l);
void PillOld;

// W3 Order: categories | search + product table (type a quantity, Tab to the next row) | cart. States: over limit, overdue, past cutoff, price changed, empty.
export function OrderView({ locale }: V) {
  const t = makeT(locale); const s = useSession(); const { data: profile } = useProfile(s?.phone); const products = useAsync(() => backend.getProducts()); const khata = useAsync(() => backend.getKhata());
  const lines = useCart(); const router = useRouter(); const cutoff = getCutoff(useServerNow()); const [q, setQ] = useState(""); const [cat, setCat] = useState<Category>("sabzi"); const [busy, setBusy] = useState(false); const [err, setErr] = useState(false);
  if (products.error && !products.data) return <ErrorBox t={t} onRetry={products.reload} />;
  if (!products.data || !profile || !khata.data) return <Skeleton />;
  const total = cartTotal(lines); const { h, m } = splitHm(cutoff.msLeft);
  const blockers = orderBlockers({ total, cutoff: cutoff.state, tier: profile.tier, creditLimit: profile.creditLimit, balance: khata.data.balance, hasOverdueBill: profile.hasOverdueBill, householdMinimum: profile.householdMinimum }, lines.length);
  const changed = priceChanged(lines, products.data, profile.tier);
  const vars = { balance: formatMoney(khata.data.balance, locale), limit: formatMoney(profile.creditLimit, locale), min: formatMoney(profile.householdMinimum, locale), more: formatMoney(Math.max(0, profile.householdMinimum - total), locale), date: formatDeliveryDate(cutoff.deliveryDate, locale) };
  const searching = q.trim() !== "";
  const shown = products.data.filter((p) => (searching ? (locale === "ur" ? p.nameUr : p.nameEn).toLowerCase().includes(q.trim().toLowerCase()) || p.nameEn.toLowerCase().includes(q.trim().toLowerCase()) : p.category === cat));
  const place = async () => { setBusy(true); setErr(false); try { const o = await backend.placeOrder(lines, profile.tier); cart.clear(); router.push(`/${locale}/app/orders/${o.id}?placed=1`); } catch { setErr(true); } finally { setBusy(false); } };
  const bannerTone = cutoff.state === "closing-soon" ? "warn" : cutoff.state === "closed" ? "info" : "info";
  return (
    <div className="wgrid" style={{ marginTop: 24 }}>
      <aside aria-label={t("ws.categories")}><h2 className="page-title" style={{ margin: "0 0 12px", fontSize: 20 }}>{t("ws.categories")}</h2>
        <div className="chips" role="group">{(["sabzi", "fruit", "herbs", "others"] as const).map((c) => <button key={c} className="chip" aria-pressed={!searching && cat === c} onClick={() => { setCat(c); setQ(""); }}>{t(`cat.${c}` as MessageKey)}</button>)}</div></aside>
      <section>
        <div className="field"><label htmlFor="q" style={{ fontSize: 13, fontWeight: 500 }}>{t("c.catalog.search")}</label><input id="q" className="input" placeholder={t("c.catalog.search")} value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {shown.length === 0 ? <Empty title={t("c.catalog.empty", { q })} /> : <table className="tbl" style={{ marginTop: 16 }}><thead><tr><th>{t("ws.col.product")}</th><th>{t("ws.col.unit")}</th><th>{t("ws.col.price")}</th><th>{t("ws.col.qty")}</th></tr></thead>
          <tbody>{shown.map((p) => <ProductRow key={p.id} p={p} locale={locale} tier={profile.tier} />)}</tbody></table>}
        <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>{t("ws.tabHint")}</p>
      </section>
      <aside aria-label={t("w.cart.yours")} style={{ position: "sticky", top: 80, display: "grid", gap: 12 }}>
        <h2 className="page-title" style={{ margin: 0, fontSize: 20 }}>{t("w.cart.yours")}</h2>
        <p className={`alert ${bannerTone}`} style={{ margin: 0 }}>{cutoff.state === "closed" ? t("cutoff.banner.closed") : `${t(cutoff.state === "closing-soon" ? "cutoff.banner.closing" : "cutoff.banner.countdown", { h, m })} · ${t("cart.sub", { date: vars.date })}`}</p>
        {changed.length > 0 && <p className="alert warn">{t("cart.priceChanged.body")} <button className="link" onClick={() => lines.forEach((l) => { const p = products.data!.find((x) => x.id === l.productId); if (p) cart.set({ ...l, priceAtAdd: priceFor(p, l.unit, profile.tier) }); })}>{t("cart.update")}</button></p>}
        {blockers.includes("overLimit") && <p className="alert" role="alert"><b>{t("cart.overLimit.title")}</b><br />{t("cart.overLimit.body", vars)}</p>}
        {blockers.includes("overdueBill") && <p className="alert" role="alert"><b>{t("cart.overdue.title")}</b><br />{t("cart.overdue.body")}</p>}
        {blockers.includes("householdMin") && <p className="alert warn"><b>{t("cart.householdMin.title", vars)}</b><br />{t("cart.householdMin.body", vars)}</p>}
        {cutoff.state === "closed" && <p className="alert info">{t("cart.pastCutoff.body", vars)}</p>}
        {lines.length === 0 ? <p className="muted">{t("cart.empty")}</p> : <table className="tbl"><thead><tr><th>{t("ws.col.item")}</th><th>{t("ws.col.qty")}</th><th>{t("ws.col.total")}</th></tr></thead>
          <tbody>{lines.map((l) => <tr key={l.productId + l.unit}><td><Thumb />{pname(l.productId, locale)}</td><td>{l.qty} {t(`unit.${l.unit}` as MessageKey)}</td><td>{formatMoney(lineTotal(l), locale)}</td></tr>)}</tbody></table>}
        <p style={{ fontSize: 22, fontWeight: 700 }}>{t("cart.total")} {formatMoney(total, locale)}</p>
        {blockers.some((b) => b !== "empty") && <p className="err">{t("w.ordering.blocked")}</p>}
        {err && <p className="err" role="alert">{t("state.error")}</p>}
        <button className="btn btn-primary" style={{ justifySelf: "start" }} disabled={busy || blockers.length > 0} aria-busy={busy} onClick={place}>{busy ? t("common.loading") : t("cart.placeOrder")}</button>
      </aside>
    </div>
  );
}
function ProductRow({ p, locale, tier }: { p: (typeof sampleProducts)[number]; locale: Locale; tier: "household" | "business" | "vip" }) {
  const t = makeT(locale); const lines = useCart(); const [ui, setUi] = useState(0); const u = p.units[ui]; const price = priceFor(p, u.code, tier);
  const line = lines.find((l) => l.productId === p.id && l.unit === u.code); const [txt, setTxt] = useState(line ? String(line.qty) : "");
  const commit = (v: string) => { const n = Number(v); if (!n || n <= 0) { cart.remove(p.id, u.code); return; } cart.set({ productId: p.id, unit: u.code, qty: clampQty(n, u), priceAtAdd: price }); };
  return (
    <tr style={{ opacity: p.inStock ? 1 : 0.55 }}>
      <td><Thumb />{p.nameEn} · <span lang="ur">{p.nameUr}</span></td>
      <td>{p.units.length > 1 ? <select className="qty-in" style={{ width: "auto" }} aria-label={t("ws.col.unit")} value={ui} onChange={(e) => { setUi(+e.target.value); setTxt(""); }}>{p.units.map((x, i) => <option key={x.code} value={i}>{t(`unit.${x.code}` as MessageKey)}</option>)}</select> : t(`unit.${u.code}` as MessageKey)}</td>
      <td>{p.inStock ? formatMoney(price, locale) : t("p.outOfStock")}</td>
      <td><input className="qty-in ltr" dir="ltr" inputMode="decimal" aria-label={`${locale === "ur" ? p.nameUr : p.nameEn} ${t("ws.col.qty")}`} disabled={!p.inStock} value={txt}
        placeholder="0" onChange={(e) => { const v = e.target.value.replace(/[^\d.]/g, ""); setTxt(v); commit(v); }} /></td>
    </tr>);
}

// W4 Orders: status filter chips + table
export function OrdersView({ locale }: V) {
  const t = makeT(locale); const r = useAsync(() => backend.getOrders()); const [f, setF] = useState("all");
  if (r.loading && !r.data) return <Skeleton />; if (r.error && !r.data) return <ErrorBox t={t} onRetry={r.reload} />;
  if (!r.data?.length) return <Empty title={t("orders.empty")} action={t("orders.emptyAction")} href={`/${locale}/app/order`} />;
  const list = r.data.filter((o) => f === "all" || o.status === f);
  return <div><h1 className="page-title">{t("orders.title")}</h1>
    <div className="chips" role="group">{[["all", t("ws.allDates")], ["placed", t("status.placed")], ["confirmed", t("status.confirmed")], ["outForDelivery", t("status.outForDelivery")], ["delivered", t("status.delivered")]].map(([k, l]) => <button key={k} className="chip" aria-pressed={f === k} onClick={() => setF(k)}>{l}</button>)}</div>
    <table className="tbl" style={{ marginTop: 16 }}><thead><tr><th>{t("ws.col.order")}</th><th>{t("ws.col.delivery")}</th><th>{t("ws.col.status")}</th><th>{t("ws.col.total")}</th><th /></tr></thead>
      <tbody>{list.map((o) => <tr key={o.id}><td>{o.id}</td><td>{day(o.deliveryDate, locale)}</td><td><Pill t={t} s={o.status} /></td><td>{formatMoney(o.total, locale)}</td><td><Link className="link" href={`/${locale}/app/orders/${o.id}`}>{t("ws.view")}</Link></td></tr>)}</tbody></table></div>;
}

// W5 Order detail (+ order placed banner, cancel confirm, locked after cutoff)
export function OrderDetailView({ locale, id }: V & { id: string }) {
  const t = makeT(locale); const r = useAsync(() => backend.getOrder(id)); const cutoff = getCutoff(useServerNow()); const router = useRouter();
  const [confirm, setConfirm] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState(false);
  const placed = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("placed");
  const o: Order | undefined = r.data;
  if (r.error && !o) return <ErrorBox t={t} onRetry={r.reload} />; if (!o) return <Skeleton />;
  const cancel = async () => { setBusy(true); try { await backend.cancelOrder(o.id); router.push(`/${locale}/app/orders`); } catch { setErr(true); } finally { setBusy(false); } };
  const delivered = o.status === "delivered";
  return (
    <div>
      {placed && <p className="alert info" role="status" style={{ marginTop: 16 }}><b>{t("order.placed.title")}</b> · {t("order.placed.body", { date: formatDeliveryDate(new Date(o.deliveryDate), locale) })}</p>}
      <h1 className="page-title">{t("ws.orderTitle", { id: o.id, date: day(o.deliveryDate, locale) })}</h1>
      <div className="chips"><Pill t={t} s={o.status} /><span className="chip" style={{ display: "inline-flex", alignItems: "center" }}>{t("ws.flow")}</span></div>
      <div className="two" style={{ marginTop: 16 }}>
        <div><table className="tbl"><thead><tr><th>{t("ws.col.item")}</th><th>{t("ws.col.ordered")}</th>{delivered && <th>{t("ws.col.delivered")}</th>}<th>{t("ws.col.total")}</th></tr></thead>
          <tbody>{o.lines.map((l) => <tr key={l.productId + l.unit}><td><Thumb />{pname(l.productId, locale)}</td><td>{l.qty} {t(`unit.${l.unit}` as MessageKey)}</td>{delivered && <td>{l.qty} {t(`unit.${l.unit}` as MessageKey)}</td>}<td>{formatMoney(Math.round(l.qty * l.lockedPrice), locale)}</td></tr>)}</tbody></table>
          <div className="row" style={{ marginTop: 16, alignItems: "center" }}>
            {delivered ? <><button className="btn btn-primary" onClick={() => { o.lines.forEach((l) => cart.set({ productId: l.productId, unit: l.unit, qty: l.qty, priceAtAdd: l.lockedPrice })); router.push(`/${locale}/app/order`); }}>{t("ws.reorder")}</button><button className="btn btn-secondary">{t("ws.report")}</button><a className="link" href="#">{t("ws.billPdf")}</a></>
            : o.status === "placed" ? (canEdit(o, cutoff.state) ? (confirm ? <div className="alert" role="alertdialog"><b>{t("order.cancelConfirm")}</b><div className="row" style={{ marginTop: 8 }}><button className="btn" style={{ background: "var(--color-danger)", color: "var(--color-on-danger)", borderColor: "var(--color-danger)" }} disabled={busy} onClick={cancel}>{t("order.cancelYes")}</button><button className="btn btn-secondary" onClick={() => setConfirm(false)}>{t("order.cancelNo")}</button></div></div> : <button className="btn btn-secondary" onClick={() => setConfirm(true)}>{t("order.cancel")}</button>) : <p className="muted">{t("order.editLocked")}</p>) : null}</div>
          {err && <p className="err" role="alert">{t("state.error")}</p>}</div>
        {delivered && <div className="hero-img" role="img" aria-label={t("ws.deliveryPhoto")}>{t("ws.deliveryPhoto")}</div>}
      </div>
    </div>);
}

// W6 Khata and pay (states: empty, near/over limit, payment rejected, upload failed, submitted)
export function KhataView({ locale }: V) {
  const t = makeT(locale); const s = useSession(); const { data: profile } = useProfile(s?.phone); const k = useAsync(() => backend.getKhata()); const pays = useAsync(() => backend.getPayments());
  const [amount, setAmount] = useState(""); const [tid, setTid] = useState(""); const [file, setFile] = useState<File | null>(null); const [m, setM] = useState(0);
  const [touched, setTouched] = useState(false); const [busy, setBusy] = useState(false); const [failed, setFailed] = useState(false); const [done, setDone] = useState(false);
  if (k.loading && !k.data) return <Skeleton />; if (k.error && !k.data) return <ErrorBox t={t} onRetry={k.reload} />; if (!k.data) return <Skeleton />;
  const limit = profile?.creditLimit ?? k.data.creditLimit; const over = overLimit(k.data.balance, limit), near = nearLimit(k.data.balance, limit);
  const months = [0, 1, 2].map((i) => { const d = new Date(); d.setMonth(d.getMonth() - i); return d.toLocaleDateString(locale === "ur" ? "ur-PK-u-nu-latn" : "en-GB", { month: "short" }); });
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setTouched(true); if (!Number(amount) || !file) return; setBusy(true); setFailed(false);
    try { await backend.submitPayment({ amount: Number(amount), method: "easypaisa", screenshotUri: file.name }); setDone(true); void pays.reload(); void k.reload(); } catch { setFailed(true); } finally { setBusy(false); } };
  const copy = (v: string) => { try { void navigator.clipboard.writeText(v); } catch {} };
  return (
    <div className="two" style={{ marginTop: 24 }}>
      <section><h1 className="page-title" style={{ marginTop: 0 }}>{t("khata.title")}</h1>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div className="card" style={{ padding: 16, background: over ? "var(--color-danger-soft)" : near ? "var(--color-warning-soft)" : undefined }}><b style={{ fontSize: 22 }}>{formatMoney(k.data.balance, locale)}</b><br /><span className="muted">{t("ws.balanceLimit", { limit: formatMoney(limit, locale) })}</span>{(over || near) && <p><b>{over ? t("khata.overLimit") : t("khata.nearLimit")}</b></p>}</div>
          <div className="card" style={{ padding: 16 }}><b style={{ fontSize: 22 }}>{k.data.dueAt ? day(k.data.dueAt, locale) : "—"}</b><br /><span className="muted">{t("ws.nextDue")}</span></div></div>
        <div className="chips" style={{ marginBlock: 16 }}>{months.map((x, i) => <button key={x} className="chip" aria-pressed={m === i} onClick={() => setM(i)}>{x}</button>)}</div>
        {k.data.entries.length === 0 ? <Empty title={t("khata.empty")} /> : <table className="tbl"><thead><tr><th>{t("ws.col.date")}</th><th>{t("ws.col.entry")}</th><th>{t("ws.col.amount")}</th></tr></thead>
          <tbody>{k.data.entries.map((e) => <tr key={e.id}><td>{day(e.at, locale)}</td><td>{t(`khata.entry.${e.kind}` as MessageKey, { ref: e.ref })}</td><td>{formatMoney(e.amount, locale)}</td></tr>)}</tbody></table>}
        {pays.data && pays.data.length > 0 && <table className="tbl" style={{ marginTop: 16 }}><tbody>{pays.data.map((p) => <tr key={p.id}><td>{formatMoney(p.amount, locale)}</td><td><Pill t={t} s={p.status} />{p.status === "rejected" && <span className="err"> {t("pay.rejected", { reason: p.reason ?? "" })}</span>}</td></tr>)}</tbody></table>}
      </section>
      <section style={{ display: "grid", gap: 12 }}>
        <h2 className="page-title" style={{ margin: "8px 0 0", fontSize: 20 }}>{t("pay.title")}</h2>
        <button type="button" className="copybox" onClick={() => copy("03001234567")}>⧉ Easypaisa 0300 1234567 · {t("ws.copy")}</button>
        <button type="button" className="copybox" onClick={() => copy("PK00XXXX00000000")}>⧉ {t("pay.bank")} IBAN PK00 XXXX 0000 0000 · {t("ws.copy")}</button>
        {done ? <p className="alert info" role="status"><b>{t("pay.submitted.title")}</b><br />{t("pay.submitted.body")}</p> : <form onSubmit={submit} noValidate style={{ display: "grid", gap: 12 }}>
          <div className="field"><label htmlFor="amt" style={{ fontSize: 13, fontWeight: 500 }}>{t("pay.amount")}</label><input id="amt" className="input ltr" dir="ltr" inputMode="numeric" placeholder="Rs 10,000" value={amount} aria-invalid={touched && !Number(amount)} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} />{touched && !Number(amount) && <p className="err">{t("pay.error.amount")}</p>}</div>
          <div className="field"><label htmlFor="tid" style={{ fontSize: 13, fontWeight: 500 }}>{t("ws.tid")}</label><input id="tid" className="input ltr" dir="ltr" value={tid} onChange={(e) => setTid(e.target.value)} placeholder="TID" /></div>
          <label className="dropbox" htmlFor="shot"><span aria-hidden="true">📷</span>{file ? file.name : t("ws.upload")}<input id="shot" type="file" accept="image/*" style={{ position: "absolute", opacity: 0, width: 1, height: 1 }} onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
          {touched && !file && <p className="err">{t("pay.error.screenshot")}</p>}
          {failed && <p className="alert" role="alert">{t("pay.failed")}</p>}
          <button className="btn btn-primary" style={{ justifySelf: "start" }} disabled={busy} aria-busy={busy}>{busy ? t("common.loading") : failed ? t("common.retry") : t("pay.submit")}</button></form>}
      </section>
    </div>);
}

// W7 Bills (PDF opens in a viewer or downloads)
export function BillsView({ locale }: V) {
  const t = makeT(locale); const r = useAsync(() => backend.getBills()); const [tab, setTab] = useState(0);
  if (r.loading && !r.data) return <Skeleton />; if (r.error && !r.data) return <ErrorBox t={t} onRetry={r.reload} />; if (!r.data?.length) return <Empty title={t("w.bills.empty")} />;
  const map = { paid: "verified", due: "pending", overdue: "rejected" } as const;
  return <div><h1 className="page-title">{t("w.bills.title")}</h1>
    <div className="chips" role="group">{[t("ws.periodBills"), t("ws.orderBills")].map((l, i) => <button key={l} className="chip" aria-pressed={tab === i} onClick={() => setTab(i)}>{l}</button>)}</div>
    {tab === 1 ? <Empty title={t("w.bills.empty")} /> : <table className="tbl" style={{ marginTop: 16 }}><thead><tr><th>{t("ws.col.period")}</th><th>{t("ws.col.amount")}</th><th>{t("ws.col.status")}</th><th>{t("ws.col.download")}</th></tr></thead>
      <tbody>{r.data.map((b) => <tr key={b.id}><td>{b.period}</td><td>{formatMoney(b.amount, locale)}</td><td><Pill t={t} s={map[b.status]} /></td><td><a className="link" href={b.pdfUrl} download>{t("ws.pdf")}</a></td></tr>)}</tbody></table>}</div>;
}

// W8 Standing orders: list on the left, edit schedule on the right
export function StandingView({ locale }: V) {
  const t = makeT(locale); const r = useAsync(() => backend.getStandingOrders()); const [saved, setSaved] = useState(false); const [local, setLocal] = useState<StandingOrder[] | null>(null); const [sel, setSel] = useState(0);
  const list = local ?? r.data;
  if (r.loading && !list) return <Skeleton />; if (r.error && !list) return <ErrorBox t={t} onRetry={r.reload} />; if (!list?.length) return <Empty title={t("w.standing.empty")} />;
  const upd = (id: string, f: (o: StandingOrder) => StandingOrder) => { setSaved(false); setLocal(list.map((o) => (o.id === id ? f(o) : o))); };
  const o = list[Math.min(sel, list.length - 1)]; const order = [1, 2, 3, 4, 5, 6, 0];
  const range = (days: number[]) => { const d = order.filter((x) => days.includes(x)); return d.length > 2 && order.indexOf(d[d.length - 1]) - order.indexOf(d[0]) === d.length - 1 ? `${t(`w.day.${d[0]}` as MessageKey)}–${t(`w.day.${d[d.length - 1]}` as MessageKey)}` : d.map((x) => t(`w.day.${x}` as MessageKey)).join(", "); };
  return <div><h1 className="page-title">{t("w.standing.title")}</h1>
    <div className="two">
      <div><table className="tbl"><thead><tr><th>{t("ws.col.name")}</th><th>{t("ws.col.days")}</th><th>{t("ws.col.items")}</th><th>{t("ws.col.state")}</th></tr></thead>
        <tbody>{list.map((x, i) => <tr key={x.id} onClick={() => setSel(i)} style={{ cursor: "pointer", background: i === sel ? "var(--color-primary-soft)" : undefined }}><td>{t("standing.name", { n: i + 1 })}</td><td>{range(x.days)}</td><td>{x.lines.length}</td><td>{x.active ? t("ws.on") : t("ws.off")}</td></tr>)}</tbody></table>
        <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setSaved(false)}>{t("ws.addStanding")}</button></div>
      <div style={{ display: "grid", gap: 12 }}>
        <h2 className="page-title" style={{ margin: 0, fontSize: 20 }}>{t("ws.editSchedule", { date: "—" })}</h2>
        <div className="chips" role="group">{order.map((d) => <button key={d} className="chip" aria-pressed={o.days.includes(d)} onClick={() => upd(o.id, (x) => ({ ...x, days: x.days.includes(d) ? x.days.filter((y) => y !== d) : [...x.days, d] }))}>{t(`w.day.${d}` as MessageKey)}</button>)}</div>
        {o.lines.map((l) => <div key={l.productId + l.unit} className="card kv" style={{ padding: 12, alignItems: "center" }}><span><Thumb />{pname(l.productId, locale)} ({t(`unit.${l.unit}` as MessageKey)})</span>
          <input className="qty-in ltr" dir="ltr" inputMode="decimal" aria-label={t("ws.col.qty")} value={l.qty} onChange={(e) => upd(o.id, (x) => ({ ...x, lines: x.lines.map((y) => (y === l ? { ...y, qty: Number(e.target.value.replace(/[^\d.]/g, "")) || 0 } : y)) }))} /></div>)}
        <div className="field"><label style={{ fontSize: 13, fontWeight: 500 }}>{t("ws.autoPlace")}</label><input className="input" value="9:00 pm" readOnly /></div>
        <label className="row" style={{ alignItems: "center" }}><input type="checkbox" checked={o.active} onChange={(e) => upd(o.id, (x) => ({ ...x, active: e.target.checked }))} style={{ width: 24, height: 24 }} /> {t("w.standing.active")}</label>
        <button className="btn btn-primary" style={{ justifySelf: "start" }} onClick={async () => { await backend.saveStandingOrder(o); setSaved(true); }}>{t("w.standing.save")}</button>{saved && <p role="status" className="alert info">{t("w.standing.saved")}</p>}</div></div></div>;
}
void supportPhone;
