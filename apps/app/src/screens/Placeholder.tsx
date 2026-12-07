import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "../theme";
// Stand-in for a real screen. Replace per screen code (C6, M1, D1 ...) as each is built from Figma.
export default function Placeholder({ code, title }: { code: string; title: string }) {
  const { colors } = useTheme();
  return (
    <View style={[s.box, { backgroundColor: colors.bg }]}>
      <Text style={{ color: colors.accentStrong, fontWeight: "700" }}>{code}</Text>
      <Text style={{ color: colors.text, fontSize: 24, lineHeight: 32, fontWeight: "700" }}>{title}</Text>
    </View>
  );
}
const s = StyleSheet.create({ box: { flex: 1, padding: 16, paddingTop: 48, gap: 4 } });
