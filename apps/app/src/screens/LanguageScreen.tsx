import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";
import { Button } from "../ui/kit";
import { Wordmark } from "../ui/layout";
import { Text } from "../ui/Text";

// C1 Splash + language. First launch only; the choice is remembered (saved in I18nProvider).
export default function LanguageScreen({ onChosen }: { onChosen: () => void }) {
  const { t, setLocale } = useI18n(); const { colors } = useTheme();
  const pick = async (l: "en" | "ur") => { await setLocale(l); onChosen(); };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 16, paddingBottom: 80 }}>
        <Wordmark size={44} />
        <Text variant="bodyL" style={{ textAlign: "center" }}>{t("splash.tagline")}</Text>
        <Text variant="body" muted style={{ textAlign: "center" }}>{t("splash.choose")}</Text>
      </View>
      <View style={{ padding: 16, gap: 12, backgroundColor: colors.surface }}>
        <Button size="L" label={t("splash.english")} onPress={() => void pick("en")} />
        <Button size="L" kind="secondary" label={t("splash.urdu")} onPress={() => void pick("ur")} />
      </View>
    </SafeAreaView>
  );
}
