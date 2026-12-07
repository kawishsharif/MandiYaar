import Svg, { Circle, Path, Rect } from "react-native-svg";
import { useTheme } from "../theme";

/**
 * Stand-in icon set (24px, 2px strokes) until the exported Material Symbols Rounded SVGs from Figma are dropped in.
 * Active tab = filled variant (guide 4). Same names as the Figma Foundations page.
 */
export type IconName = "home" | "grid" | "orders" | "wallet" | "person" | "bell" | "search" | "mic" | "plus" | "minus" | "check" | "back" | "clock" | "history" | "checkCircle" | "cart" | "leaf" | "alert" | "copy" | "camera" | "cash" | "settings";
const P: Record<IconName, { d: string[]; circle?: [number, number, number]; fillable?: boolean }> = {
  settings: { d: ["M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"], circle: [12, 12, 3.5] },
  copy: { d: ["M9 9h10v11H9z", "M5 15V4h10"] },
  camera: { d: ["M4 8h4l2-3h4l2 3h4v11H4z"], circle: [12, 13, 3.5] },
  cash: { d: ["M3 7h18v10H3z", "M7 12h.01", "M17 12h.01"], circle: [12, 12, 2.5] },
  home: { d: ["M4 11l8-7 8 7v9h-5v-6H9v6H4z"], fillable: true },
  grid: { d: ["M4 4h7v7H4z", "M13 4h7v7h-7z", "M4 13h7v7H4z", "M13 13h7v7h-7z"], fillable: true },
  orders: { d: ["M6 3h12v18l-3-2-3 2-3-2-3 2z", "M9 8h6", "M9 12h6"], fillable: true },
  wallet: { d: ["M3 7a2 2 0 012-2h13v3", "M3 7v11a2 2 0 002 2h14a1 1 0 001-1V9a1 1 0 00-1-1H5a2 2 0 01-2-1z", "M16 14h2"], fillable: true },
  person: { d: ["M12 12a4 4 0 100-8 4 4 0 000 8z", "M4 21c0-4 4-6 8-6s8 2 8 6z"], fillable: true },
  bell: { d: ["M12 3a6 6 0 00-6 6v4l-2 3h16l-2-3V9a6 6 0 00-6-6z", "M10 20a2 2 0 004 0"] },
  search: { d: ["M20 20l-4.2-4.2"], circle: [11, 11, 6] },
  mic: { d: ["M9 4a3 3 0 016 0v7a3 3 0 01-6 0z", "M5 11a7 7 0 0014 0", "M12 18v3"] },
  plus: { d: ["M12 5v14", "M5 12h14"] }, minus: { d: ["M5 12h14"] }, check: { d: ["M5 12.5l4.5 4.5L19 7.5"] },
  back: { d: ["M19 12H5", "M11 6l-6 6 6 6"] },
  clock: { d: ["M12 7v5l3 2"], circle: [12, 12, 9] },
  history: { d: ["M12 7v5l3 2", "M3 12a9 9 0 109-9 9 9 0 00-7 3.5", "M3 4v3.5h3.5"] },
  checkCircle: { d: ["M8 12.5l3 3 5-6"], circle: [12, 12, 9] },
  cart: { d: ["M3 4h2l2.5 11h10l2-8H6.5", "M9 20a1 1 0 100-.01", "M17 20a1 1 0 100-.01"] },
  leaf: { d: ["M5 19c0-8 5-13 14-14 0 9-5 14-13 14z", "M5 19l7-7"] },
  alert: { d: ["M12 8v5", "M12 16.5v.5"], circle: [12, 12, 9] },
};
export function Icon({ name, size = 24, color, filled }: { name: IconName; size?: number; color?: string; filled?: boolean }) {
  const { colors } = useTheme(); const c = color ?? colors.text; const def = P[name]; const fill = filled && def.fillable ? c : "none";
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {def.circle && <Circle cx={def.circle[0]} cy={def.circle[1]} r={def.circle[2]} stroke={c} strokeWidth={2} fill="none" />}
      {def.d.map((d, i) => <Path key={i} d={d} stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill={i === 0 ? fill : "none"} />)}
    </Svg>
  );
}
export const _r = Rect;
