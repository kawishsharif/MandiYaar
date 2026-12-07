import type { Locale } from "@mandiyaar/shared";
import { HomeGate } from "./HomeGate";
export default async function Home({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return <HomeGate locale={locale} />;
}
