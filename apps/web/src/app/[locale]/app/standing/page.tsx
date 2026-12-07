import type { Locale } from "@mandiyaar/shared";
import { StandingView } from "@/components/site/views";
export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) { const { locale } = await params; return <StandingView locale={locale} />; }
