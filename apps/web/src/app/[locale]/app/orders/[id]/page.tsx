import type { Locale } from "@mandiyaar/shared";
import { OrderDetailView } from "@/components/site/views";
export default async function Page({ params }: { params: Promise<{ locale: Locale; id: string }> }) { const { locale, id } = await params; return <OrderDetailView locale={locale} id={id} />; }
