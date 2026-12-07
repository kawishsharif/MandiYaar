import { sampleProducts, type Product } from "@mandiyaar/shared";
import { useI18n } from "../../i18n";
/** Localised product name. In production names come from the backend in both languages. */
export const useName = () => { const { locale } = useI18n(); return (p: Pick<Product, "id"> & Partial<Product>) => { const f = sampleProducts.find((x) => x.id === p.id); return f ? (locale === "ur" ? f.nameUr : f.nameEn) : p.id; }; };
