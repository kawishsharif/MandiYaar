import { notFound } from "next/navigation";
import { SignupForm } from "./SignupForm";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (locale !== "en" && locale !== "ur") notFound();
  return <SignupForm locale={locale} />;
}
