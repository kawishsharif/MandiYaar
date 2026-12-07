"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { backend, canEdit, cartTotal, clampQty, formatDeliveryDate, formatMoney, getCutoff, lineTotal, makeT, orderBlockers, overLimit, nearLimit, priceChanged, priceFor, sampleProducts, type Locale, type MessageKey, type Order, type StandingOrder } from "@mandiyaar/shared";
import { cart, useAsync, useCart, useProfile, useServerNow, useSession } from "@/lib/hooks";

type V = { locale: Locale };
const pname = (id: string, l: Locale) => { const p = sampleProducts.find((x) => x.id === id); return p ? (l === "ur" ? p.nameUr : p.nameEn) : id; };
const Skeleton = ({ n = 3 }: { n?: number }) => <div style={{ display: "grid", gap: 12 }} aria-busy="true">{Array.from({ length: n }, (_, i) => <div key={i} className="card" style={{ height: 72, background: "var(--color-disabled-bg)" }} />)}</div>;
const ErrorBox = ({ t, onRetry }: { t: ReturnType<typeof makeT>; onRetry: () => void }) => <div className="card panel" style={{ margin: "32px auto", textAlign: "center" }}><p>{t("state.error")}</p><button className="btn btn-primary" onClick={onRetry}>{t("common.retry")}</button></div>;
const Empty = ({ title, action, href }: { title: string; action?: string; href?: string }) => <div className="card panel" style={{ margin: "32px auto", textAlign: "center" }}><p className="h2" style={{ fontSize: 22 }}>{title}</p>{action && href && <Link className="btn btn-primary" href={href}>{action}</Link>}</div>;
const Pill = ({ t, s }: { t: ReturnType<typeof makeT>; s: string }) => { const tone: Record<string, [string, string]> = { placed: ["primary-soft", "primary"], confirmed: ["primary-soft", "primary"], outForDelivery: ["warning-soft", "warning-strong"], delivered: ["success-soft", "success-strong"], cancelled: ["disabled-bg", "text-muted"], pending: ["warning-soft", "warning-strong"], verified: ["success-soft", "success-strong"], rejected: ["danger-soft", "danger"] };
  const [bg, fg] = tone[s] ?? tone.placed; return <span style={{ background: `var(--color-${bg})`, color: `var(--color-${fg})`, borderRadius: 999, padding: "2px 10px", fontSize: 13, fontWeight: 600 }}>{t(`status.${s}` as MessageKey)}</span>; };

// W3 Order: catalog + cart side by side on desktop. States: over limit, overdue, past cutoff, price changed, empty.
export function OrderView({ locale }: V) {
  const t = makeT(locale); const s = useSession(); const { data: profile } = useProfile(s?.phone); const products = useAsync(() => backend.getProducts()); const khata = useAsync(() => backend.getKhata());
  const lines = useCart(); const router = useRouter(); const cutoff = getCutoff(useServerNow()); const [q, setQ] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState(false);
  if (products.error && !products.data) return <ErrorBox t={t} onRetry={products.reload} />;
  if (!products.data || !profile || !khata.data) return <Skeleton />;
  const total = cartTotal(lines);
  const blockers = orderBlockers({ total, cutoff: cutoff.state, tier: profile.tier, creditLimit: profile.creditLimit, balance: khata.data.balance, hasOverdueBill: profile.hasOverdueBill, householdMinimum: profile.householdMinimum }, lines.length);
  const changed = priceChanged(lines, products.data, profile.tier);
  const vars = { balance: formatMoney(khata.data.balance, locale), limit: formatMoney(profile.creditLimit, locale), min: formatMoney(profile.householdMinimum, locale), more: formatMoney(Math.max(0, profile.householdMinimum - total), locale), date: formatDeliveryDate(cutoff.deliveryDate, locale) };
  const shown = products.data.filter((p) => (locale === "ur" ? p.nameUr : p.nameEn).toLowerCase().includes(q.trim().toLowerCase()));
  const place = async () => { setBusy(true); setErr(false); try { const o = await backend.placeOrder(lines, profile.tier); cart.clear(); router.push(`/${locale}/app/orders/${o.id}?placed=1`); } catch { setErr(true); } finally { setBusy(false); } };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,2fr) minmax(280px,1fr)", gap: 24, alignItems: "start" }} className="order-grid">
      <section>
        <div className="field"><label htmlFor="q">{t("c.catalog.search")}</label><input id="q" className="input" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {cutoff.state === "closed" && <p className="alert info" style={{ marginTop: 12 }}>{t("p.pastCutoff")}</p>}
        {shown.length === 0 ? <Empty title={t("c.catalog.empty", { q })} /> : <div style={{ display: "grid", gap: 12, marginTop: 16 }}>{shown.map((p) => <ProductRow key={p.id} p={p} locale={locale} tier={profile.tier} />)}</div>}
      </section>
      <aside className="card panel" aria-label={t("w.cart.yours")} style={{ position: "sticky", top: 80 }}>
        <h2 className="h2" style={{ fontSize: 22 }}>{t("cart.title")}</h2>
        {lines.length === 0 ? <p className="muted">{t("cart.empty")}</p> : <>
          {changed.length > 0 && <p className="alert warn">{t("cart.priceChanged.body")} <button className="link" onClick={() => lines.forEach((l) => { const p = products.data!.find((x) => x.id === l.productId); if (p) cart.set({ ...l, priceAtAdd: priceFor(p, l.unit, profile.tier) }); })}>{t("cart.update")}</button></p>}
          {blockers.includes("overLimit") && <p className="alert" role="alert"><b>{t("cart.overLimit.title")}</b><br />{t("cart.overLimit.body", vars)}</p>}
          {blockers.includes("overdueBill") && <p className="alert" role="alert"><b>{t("cart.overdue.title")}</b><br />{t("cart.overdue.body")}</p>}
          {blockers.includes("householdMin") && <p className="alert warn"><b>{t("cart.householdMin.title", vars)}</b><br />{t("cart.householdMin.body", vars)}</p>}
          {cutoff.state === "closed" && <p className="alert info">{t("cart.pastCutoff.body", vars)}</p>}
          {lines.map((l) => <div key={l.productId + l.unit} className="kv"><span>{pname(l.productId, locale)} · {l.qty} {t(`unit.${l.unit}` as MessageKey)}</span><span>{formatMoney(lineTotal(l), locale)} <button className="link" onClick={() => cart.remove(l.productId, l.unit)} aria-label={`${t("cart.remove")} ${pname(l.productId, locale)}`}>×</button></span></div>)}
          <div className="kv" style={{ fontWeight: 700, fontSize: 18 }}><span>{t("cart.total")}</span><span>{formatMoney(total, locale)}</span></div>
          {blockers.some((b) => b !== "empty") && <p className="err">{t("w.ordering.blocked")}</p>}
          {err && <p className="err" role="alert">{t("state.error")}</p>}
          <button className="btn btn-primary btn-block" disabled={busy || blockers.length > 0} aria-busy={busy} onClick={place}>{busy ? t("common.loading") : t("cart.placeOrder")}</button></>}
      </aside>
      <style>{`@media (max-width:899px){.order-grid{grid-template-columns:1fr!important}}`}</style>
    </div>
  );
}
function ProductRow({ p, locale, tier }: { p: (typeof sampleProducts)[number]; locale: Locale; tier: "household" | "business" | "vip" }) {
  const t = makeT(locale); const [ui, setUi] = useState(0); const u = p.units[ui]; const [qty, setQty] = useState(u.min); const price = priceFor(p, u.code, tier);
  return (
    <div className="card" style={{ padding: 16, display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap", opacity: p.inStock ? 1 : 0.55 }}>
      <div style={{ flex: "1 1 160px" }}><b>{locale === "ur" ? p.nameUr : p.nameEn}</b><div className="muted" style={{ fontSize: 13 }}>{p.inStock ? `${formatMoney(price, locale)} · ${t("p.perUnit", { unit: t(`unit.${u.code}` as MessageKey) })}` : t("p.outOfStock")}</div></div>
      {p.units.length > 1 && <select className="input" style={{ width: "auto" }} aria-label={t("p.perUnit", { unit: "" })} value={ui} onChange={(e) => { const i = +e.target.value; setUi(i); setQty(p.units[i].min); }}>{p.units.map((x, i) => <option key={x.code} value={i}>{t(`unit.${x.code}` as MessageKey)}</option>)}</select>}
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <button className="icon-btn" aria-label="−" onClick={() => setQty((q) => Math.max(u.min, +(q - u.step).toFixed(2)))}>−</button><span style={{ minWidth: 36, textAlign: "center", fontWeight: 600 }}>{qty}</span><button className="icon-btn" aria-label="+" onClick={() => setQty((q) => +(q + u.step).toFixed(2))}>+</button></div>
      <button className="btn btn-primary" disabled={!p.inStock} onClick={() => cart.set({ productId: p.id, unit: u.code, qty: clampQty(qty, u), priceAtAdd: price })}>{p.inStock ? t("p.add") : t("p.outOfStock")}</button>
    </div>);
}

// W4 Orders
export function OrdersView({ locale }: V) {
  const t = makeT(locale); const r = useAsync(() => backend.getOrders());
  if (r.loading && !r.data) return <Skeleton />; if (r.error && !r.data) return <ErrorBox t={t} onRetry={r.reload} />;
  if (!r.data?.length) return <Empty title={t("orders.empty")} action={t("orders.emptyAction")} href={`/${locale}/app/order`} />;
  return <div style={{ display: "grid", gap: 12 }}><h1 className="h2">{t("orders.title")}</h1>{r.data.map((o) => <Link key={o.id} href={`/${locale}/app/orders/${o.id}`} className="card" style={{ padding: 16, display: "flex", justifyContent: "space-between", gap: 12 }}><span><b>{o.id}</b><br /><span className="muted">{formatDeliveryDate(new Date(o.deliveryDate), locale)} · {formatMoney(o.total, locale)}</span></span><Pill t={t} s={o.status} /></Link>)}</div>;
}

// W5 Order detail (+ order placed banner, cancel confirm, locked after cutoff)
export function OrderDetailView({ locale, id }: V & { id: string }) {
  const t = makeT(locale); const r = useAsync(() => backend.getOrder(id)); const cutoff = getCutoff(useServerNow()); const router = useRouter();
  const [confirm, setConfirm] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState(false);
  const placed = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("placed");
  const o: Order | undefined = r.data;
  if (r.error && !o) return <ErrorBox t={t} onRetry={r.reload} />; if (!o) return <Skeleton />;
  const cancel = async () => { setBusy(true); try { await backend.cancelOrder(o.id); router.push(`/${locale}/app/orders`); } catch { setErr(true); } finally { setBusy(false); } };
  return (
    <div className="card panel" style={{ maxWidth: 640 }}>
      {placed && <p className="alert info" role="status"><b>{t("order.placed.title")}</b> · {t("order.placed.body", { date: formatDeliveryDate(new Date(o.deliveryDate), locale) })}</p>}
      <h1 className="h2" style={{ fontSize: 26 }}>{t("order.detail", { id: o.id })}</h1><Pill t={t} s={o.status} />
      {o.lines.map((l) => <div key={l.productId + l.unit} className="kv"><span>{pname(l.productId, locale)} · {l.qty} {t(`unit.${l.unit}` as MessageKey)}</span><span>{formatMoney(l.lockedPrice, locale)} · {t("p.locked")}</span></div>)}
      <div className="kv" style={{ fontWeight: 700 }}><span>{t("cart.total")}</span><span>{formatMoney(o.total, locale)}</span></div>
      {o.status === "placed" && (canEdit(o, cutoff.state) ? (confirm ? <div className="alert" role="alertdialog"><b>{t("order.cancelConfirm")}</b><div className="row" style={{ marginTop: 8 }}><button className="btn" style={{ background: "var(--color-danger)", color: "var(--color-on-danger)", borderColor: "var(--color-danger)" }} disabled={busy} onClick={cancel}>{t("order.cancelYes")}</button><button className="btn btn-secondary" onClick={() => setConfirm(false)}>{t("order.cancelNo")}</button></div></div> : <button className="btn btn-secondary" onClick={() => setConfirm(true)}>{t("order.cancel")}</button>) : <p className="muted">{t("order.editLocked")}</p>)}
      {err && <p className="err" role="alert">{t("state.error")}</p>}
    </div>);
}

// W6 Khata and pay (states: empty, near/over limit, payment rejected, upload failed, submitted)
export function KhataView({ locale }: V) {
  const t = makeT(locale); const s = useSession(); const { data: profile } = useProfile(s?.phone); const k = useAsync(() => backend.getKhata()); const pays = useAsync(() => backend.getPayments());
  const [amount, setAmount] = useState(""); const [method, setMethod] = useState<"easypaisa" | "bank">("easypaisa"); const [file, setFile] = useState<File | null>(null);
  const [touched, setTouched] = useState(false); const [busy, setBusy] = useState(false); const [failed, setFailed] = useState(false); const [done, setDone] = useState(false);
  if (k.loading && !k.data) return <Skeleton />; if (k.error && !k.data) return <ErrorBox t={t} onRetry={k.reload} />; if (!k.data) return <Skeleton />;
  const limit = profile?.creditLimit ?? k.data.creditLimit; const over = overLimit(k.data.balance, limit), near = nearLimit(k.data.balance, limit);
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setTouched(true); if (!Number(amount) || !file) return; setBusy(true); setFailed(false);
    try { await backend.submitPayment({ amount: Number(amount), method, screenshotUri: file.name }); setDone(true); void pays.reload(); void k.reload(); } catch { setFailed(true); } finally { setBusy(false); } };
  return (
    <div style={{ display: "grid", gap: 24, gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", alignItems: "start" }}>
      <section style={{ display: "grid", gap: 12 }}>
        <div className="card panel" style={{ background: over ? "var(--color-danger-soft)" : near ? "var(--color-warning-soft)" : undefined }}>
          <span className="muted">{t("khata.balance")}</span><span className="cutoff-num" style={{ color: over ? "var(--color-danger)" : undefined }}>{formatMoney(k.data.balance, locale)}</span>
          {limit > 0 && <span className="muted">{t("c.home.limit", { limit: formatMoney(limit, locale) })}</span>}{(over || near) && <b>{over ? t("khata.overLimit") : t("khata.nearLimit")}</b>}</div>
        {k.data.entries.length === 0 ? <Empty title={t("khata.empty")} /> : k.data.entries.map((e) => <div key={e.id} className="card kv" style={{ padding: 12 }}><span>{t(`khata.entry.${e.kind}` as MessageKey, { ref: e.ref })}</span><span>{e.kind === "order" ? "" : "−"}{formatMoney(e.amount, locale)}</span></div>)}
      </section>
      <section className="card panel">
        <h2 className="h2" style={{ fontSize: 22 }}>{t("pay.title")}</h2>
        {done ? <p className="alert info" role="status"><b>{t("pay.submitted.title")}</b><br />{t("pay.submitted.body")}</p> : <form onSubmit={submit} noValidate style={{ display: "grid", gap: 12 }}>
          <div className="row" role="radiogroup">{(["easypaisa", "bank"] as const).map((m) => <button type="button" key={m} role="radio" aria-checked={method === m} className={`btn ${method === m ? "btn-primary" : "btn-secondary"}`} onClick={() => setMethod(m)}>{t(`pay.${m}` as MessageKey)}</button>)}</div>
          <div className="field"><label htmlFor="amt">{t("pay.amount")}</label><input id="amt" className="input ltr" dir="ltr" inputMode="numeric" value={amount} aria-invalid={touched && !Number(amount)} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} />{touched && !Number(amount) && <p className="err">{t("pay.error.amount")}</p>}</div>
          <div className="field"><label htmlFor="shot">{t("pay.screenshot")}</label><input id="shot" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />{touched && !file && <p className="err">{t("pay.error.screenshot")}</p>}</div>
          {failed && <p className="alert" role="alert">{t("pay.failed")}</p>}
          <button className="btn btn-primary btn-block" disabled={busy} aria-busy={busy}>{busy ? t("common.loading") : failed ? t("common.retry") : t("pay.submit")}</button></form>}
        {pays.data?.map((p) => <div key={p.id} className="kv"><span>{formatMoney(p.amount, locale)}</span><Pill t={t} s={p.status} /></div>)}
      </section>
    </div>);
}

// W7 Bills (PDF opens in a viewer or downloads)
export function BillsView({ locale }: V) {
  const t = makeT(locale); const r = useAsync(() => backend.getBills());
  if (r.loading && !r.data) return <Skeleton />; if (r.error && !r.data) return <ErrorBox t={t} onRetry={r.reload} />; if (!r.data?.length) return <Empty title={t("w.bills.empty")} />;
  const tone = { paid: "success", due: "warning", overdue: "danger" } as const;
  return <div style={{ display: "grid", gap: 12 }}><h1 className="h2">{t("w.bills.title")}</h1>{r.data.map((b) => <div key={b.id} className="card kv" style={{ padding: 16, alignItems: "center" }}>
    <span><b>{b.period}</b><br /><span className="muted">{formatMoney(b.amount, locale)}</span></span>
    <span style={{ display: "flex", gap: 12, alignItems: "center" }}><span style={{ background: `var(--color-${tone[b.status]}-soft)`, color: `var(--color-${tone[b.status] === "danger" ? "danger" : tone[b.status] + "-strong"})`, borderRadius: 999, padding: "2px 10px", fontWeight: 600, fontSize: 13 }}>{t(`w.bills.status.${b.status}` as MessageKey)}</span>
      <a className="btn btn-secondary" href={b.pdfUrl} download>{t("w.bills.download")}</a></span></div>)}</div>;
}

// W8 Standing orders (days of week + lines, saved with a toast-like status)
export function StandingView({ locale }: V) {
  const t = makeT(locale); const r = useAsync(() => backend.getStandingOrders()); const [saved, setSaved] = useState(false); const [local, setLocal] = useState<StandingOrder[] | null>(null);
  const list = local ?? r.data;
  if (r.loading && !list) return <Skeleton />; if (r.error && !list) return <ErrorBox t={t} onRetry={r.reload} />; if (!list?.length) return <Empty title={t("w.standing.empty")} />;
  const upd = (id: string, f: (o: StandingOrder) => StandingOrder) => { setSaved(false); setLocal(list.map((o) => (o.id === id ? f(o) : o))); };
  return <div style={{ display: "grid", gap: 12 }}><h1 className="h2">{t("w.standing.title")}</h1>{list.map((o) => <div key={o.id} className="card panel">
    <div className="row" role="group">{[0, 1, 2, 3, 4, 5, 6].map((d) => <button key={d} type="button" aria-pressed={o.days.includes(d)} className={`btn ${o.days.includes(d) ? "btn-primary" : "btn-secondary"}`} onClick={() => upd(o.id, (x) => ({ ...x, days: x.days.includes(d) ? x.days.filter((y) => y !== d) : [...x.days, d] }))}>{t(`w.day.${d}` as MessageKey)}</button>)}</div>
    {o.lines.map((l) => <div key={l.productId + l.unit} className="kv"><span>{pname(l.productId, locale)}</span><span>{l.qty} {t(`unit.${l.unit}` as MessageKey)}</span></div>)}
    <label className="row" style={{ alignItems: "center" }}><input type="checkbox" checked={o.active} onChange={(e) => upd(o.id, (x) => ({ ...x, active: e.target.checked }))} style={{ width: 24, height: 24 }} /> {t("w.standing.active")}</label>
    <button className="btn btn-primary" onClick={async () => { await backend.saveStandingOrder(o); setSaved(true); }}>{t("w.standing.save")}</button>{saved && <p role="status" className="alert info">{t("w.standing.saved")}</p>}</div>)}</div>;
}
