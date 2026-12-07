import type { Locale } from "@mandiyaar/shared";
import { SiteShell } from "@/components/site/SiteShell";
export default async function AppLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params; return <SiteShell locale={locale as Locale}>{children}</SiteShell>;
}
