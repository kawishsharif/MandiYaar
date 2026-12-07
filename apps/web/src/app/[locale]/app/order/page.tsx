import type { Locale } from "@mandiyaar/shared";
import { OrderView } from "@/components/site/views";
export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) { const { locale } = await params; return <OrderView locale={locale} />; }
