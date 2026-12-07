import { Text as RNText, type TextProps, type TextStyle } from "react-native";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";

// Type scale from the guide (3.2). Urdu gets taller lines; headings use Nastaliq for H1/Display only.
type Variant = "display" | "h1" | "h2" | "bodyL" | "body" | "caption" | "numberXL" | "buttonM" | "buttonL";
const scale: Record<Variant, { size: number; line: number; weight: "400" | "600" | "700" }> = {
  display: { size: 32, line: 40, weight: "700" }, h1: { size: 24, line: 32, weight: "700" }, h2: { size: 20, line: 28, weight: "600" },
  bodyL: { size: 17, line: 24, weight: "400" }, body: { size: 15, line: 22, weight: "400" }, caption: { size: 13, line: 18, weight: "400" },
  numberXL: { size: 40, line: 48, weight: "700" }, buttonM: { size: 15, line: 22, weight: "600" }, buttonL: { size: 17, line: 24, weight: "600" },
};
const inter = { "400": "Inter_400Regular", "600": "Inter_600SemiBold", "700": "Inter_700Bold" } as const;
const naskh = { "400": "NotoNaskhArabic_400Regular", "600": "NotoNaskhArabic_600SemiBold", "700": "NotoNaskhArabic_700Bold" } as const;

export function Text({ variant = "body", muted, color, style, ...p }: TextProps & { variant?: Variant; muted?: boolean; color?: string }) {
  const { locale } = useI18n(); const { colors } = useTheme();
  const s = scale[variant]; const ur = locale === "ur";
  const nastaliq = ur && (variant === "h1" || variant === "display");
  const st: TextStyle = {
    fontSize: s.size, lineHeight: ur ? Math.round(s.line * (nastaliq ? 1.9 : 1.6)) : s.line, // never fix text box heights
    fontFamily: nastaliq ? "NotoNastaliqUrdu_700Bold" : ur ? naskh[s.weight] : inter[s.weight],
    color: color ?? (muted ? colors.textMuted : colors.text), textAlign: "auto", writingDirection: ur ? "rtl" : "ltr",
    ...(variant === "numberXL" ? { fontVariant: ["tabular-nums"] } : null),
  };
  return <RNText {...p} style={[st, style]} />;
}
/** Phone numbers/amounts inside Urdu stay left-to-right. */
export const Ltr = ({ children, ...p }: TextProps & { variant?: Variant; muted?: boolean; color?: string }) => <Text {...p}>{"⁦"}{children}{"⁩"}</Text>;
