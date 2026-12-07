import { SectionPage } from "@/components/SectionPage";
export default async function Page({ params }: { params: Promise<{ section: string }> }) { const { section } = await params; return <SectionPage section={section} />; }
