import type { Locale } from "@mandiyaar/shared";
import { KhataView } from "@/components/site/views";
export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) { const { locale } = await params; return <KhataView locale={locale} />; }
