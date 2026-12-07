import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isRtl, locales, type Locale } from "@mandiyaar/shared";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/baloo-2/700.css";
import "@fontsource/baloo-2/800.css";
import "@fontsource/noto-naskh-arabic/400.css";
import "@fontsource/noto-naskh-arabic/600.css";
import "@fontsource/noto-naskh-arabic/700.css";
import "@fontsource/noto-nastaliq-urdu/700.css";
import "../tokens.css";
import "../globals.css";

export const metadata: Metadata = {
  title: "MandiYaar – fresh sabzi at your door",
  description: "Order by 11 pm. Fresh sabzi from I-11 Sabzi Mandi delivered by 10 am in Islamabad and Rawalpindi.",
};
export const generateStaticParams = () => locales.map((locale) => ({ locale }));

// Applies the saved theme before paint (no flash). Falls back to the phone setting via CSS.
const themeInit = `try{var t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!locales.includes(locale as Locale)) notFound();
  const l = locale as Locale;
  return (
    <html lang={l} dir={isRtl(l) ? "rtl" : "ltr"} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeInit }} /></head>
      <body>{children}</body>
    </html>
  );
}
