import Link from "next/link";
import { makeT, otherLocale, type Locale, type MessageKey } from "@mandiyaar/shared";
import { CutoffCard } from "@/components/CutoffCard";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { hasSupportPhone, supportPhone } from "@/lib/config";

export const dynamic = "force-dynamic"; // cutoff must use fresh SERVER time

const Check = ({ light }: { light?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={light ? "var(--color-warning)" : "var(--color-primary)"} strokeWidth="2.5" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);
const Icon = ({ d }: { d: string }) => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);
const icons = {
  phone: "M8 2h8a1 1 0 011 1v18a1 1 0 01-1 1H8a1 1 0 01-1-1V3a1 1 0 011-1zM11 18h2",
  stall: "M3 9l2-5h14l2 5M3 9h18M5 9v11h14V9M9 20v-6h6v6",
  truck: "M2 6h11v10H2zM13 9h4l3 3v4h-7M6 18.5a1.5 1.5 0 100 .01M17 18.5a1.5 1.5 0 100 .01",
};

export default async function Landing({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = makeT(locale);
  const serverNow = new Date().toISOString();
  const other = otherLocale(locale);
  const roles = [
    { k: "business", main: true }, { k: "household" }, { k: "driver" }, { k: "mandi" },
  ] as const;
  return (
    <>
      <header className="nav">
        <div className="container nav-in">
          <Link href={`/${locale}`} className="brand" aria-label={t("brand.name")}><Logo />
            <span>{locale === "ur" ? t("brand.name") : <><b>Mandi</b>Yaar</>}</span></Link>
          <nav className="nav-links" aria-label="Sections">
            <a href="#how">{t("nav.howItWorks")}</a><a href="#who">{t("nav.whoFor")}</a>
          </nav>
          <div className="nav-actions">
            <span className="theme-slot"><ThemeToggle label="Theme" /></span>
            <Link className="icon-btn" href={`/${other}`} hrefLang={other} lang={other === "ur" ? "ur" : "en"} style={{ display: "grid", placeItems: "center" }}>{t("nav.language")}</Link>
            <Link className="btn btn-secondary hide-sm" href={`/${locale}/login`}>{t("nav.signIn")}</Link>
            <Link className="btn btn-primary" href={`/${locale}/signup`}>{t("nav.getStarted")}</Link>
          </div>
        </div>
      </header>
      <main>
        <section className="container hero">
          <div className="hero-text">
            <h1 className="display">{t("hero.title1")}<em>{t("hero.title2")}</em></h1>
            <p className="lede">{t("hero.body")}</p>
            {locale === "en" && <p className="tagline" lang="ur" dir="rtl">{t("hero.tagline")}</p>}
            <div className="row">
              <Link className="btn btn-primary" href={`/${locale}/signup`}>{t("hero.create")}</Link>
              <Link className="btn btn-secondary" href={`/${locale}/login`}>{t("nav.signIn")}</Link>
            </div>
          </div>
          <CutoffCard locale={locale} serverNow={serverNow} />
        </section>
        <div className="scene" role="img" aria-label="">
          <div className="sun" /><div className="truck">MandiYaar</div>
        </div>
        <section id="how" className="container section">
          <h2 className="h2">{t("how.title")}</h2>
          <div className="grid3">
            {([["s1", "phone"], ["s2", "stall"], ["s3", "truck"]] as const).map(([s, ic]) => (
              <div key={s} className="card step">
                <div className="step-icon"><Icon d={icons[ic]} /></div>
                <p className="step-when">{t(`how.${s}.when` as MessageKey)}</p>
                <h3 className="step-title">{t(`how.${s}.title` as MessageKey)}</h3>
                <p className="muted body-l">{t(`how.${s}.body` as MessageKey)}</p>
              </div>
            ))}
          </div>
        </section>
        <section id="who" className="container section">
          <h2 className="h2">{t("who.title")}</h2>
          <p className="sub">{t("who.body")}</p>
          <div className="grid4">
            {roles.map((r) => (
              <div key={r.k} className={`card role${"main" in r ? " main" : ""}`}>
                {"main" in r && <span className="tag">{t("who.tag")}</span>}
                <h3>{t(`who.${r.k}.${r.k === "business" ? "title" : "title"}` as MessageKey)}</h3>
                {[1, 2, 3].map((n) => (
                  <div key={n} className="point"><Check light={"main" in r} /><span>{t(`who.${r.k}.p${n}` as MessageKey)}</span></div>
                ))}
                <span className="spacer" />
                <Link className={`btn btn-block ${"main" in r ? "btn-light" : "btn-secondary"}`} href={`/${locale}/login?new=${r.k}`}>{t(`who.${r.k}.cta` as MessageKey)}</Link>
              </div>
            ))}
          </div>
        </section>
        <section className="band section"><div className="container">
          <h2 className="h2">{t("why.title")}</h2>
          <div className="grid4" style={{ gap: 28 }}>
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="why"><i /><h3>{t(`why.p${n}.title` as MessageKey)}</h3><p>{t(`why.p${n}.body` as MessageKey)}</p></div>
            ))}
          </div>
        </div></section>
        <section className="container section cta">
          <h2 className="h2">{t("cta.title")}</h2>
          <p className="sub" style={{ marginTop: 0 }}>{t("cta.body")}</p>
          <div className="row" style={{ justifyContent: "center" }}>
            <Link className="btn btn-primary" href={`/${locale}/signup`}>{t("hero.create")}</Link>
            <Link className="btn btn-secondary" href={`/${locale}/login`}>{t("nav.signIn")}</Link>
          </div>
        </section>
      </main>
      <footer className="footer"><div className="container" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <p style={{ fontWeight: 600 }}>{t("footer.name")}</p>
        <p className="small">{t("footer.support", { phone: (hasSupportPhone ? supportPhone : t("ws.phoneTbd")) })}</p>
        <p className="small">{t("footer.copy")}</p>
      </div></footer>
    </>
  );
}
