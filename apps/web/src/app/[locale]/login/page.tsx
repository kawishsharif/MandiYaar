import type { Locale } from "@mandiyaar/shared";
import { LoginForm } from "./LoginForm";
export default async function Login({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return <LoginForm locale={locale} />;
}
