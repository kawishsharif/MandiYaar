import type { ReactNode } from "react";
import { View } from "react-native";
import { Button, Card } from "./kit";
import { Icon } from "./Icon";
import { AppHeader, Page } from "./layout";
import { Text } from "./Text";
import { useI18n } from "../i18n";
import { useTheme } from "../theme";

/** Full-screen message used for blocking states (S3 offline, C2b-d login, ...): header, one tinted card, bottom actions. */
export function StateScreen({ header, tone, heading, body, primary, secondary, onBack, extra }: {
  header: string; tone: "danger" | "warning" | "primary"; heading: string; body: string; primary: { label: string; onPress: () => void }; secondary?: { label: string; onPress: () => void }; onBack?: () => void; extra?: ReactNode;
}) {
  const { t } = useI18n(); const { colors } = useTheme();
  const c = tone === "danger" ? colors.danger : tone === "warning" ? colors.warningStrong : colors.successStrong;
  return (
    <Page header={<AppHeader title={header} onBack={onBack} backLabel={t("common.back")} />}
      bottom={<><Button size="L" label={primary.label} onPress={primary.onPress} />{secondary && <Button kind="secondary" label={secondary.label} onPress={secondary.onPress} />}</>}>
      <Card tone={tone} style={{ paddingVertical: 24, gap: 8 }} >
        <View accessibilityRole="alert" style={{ gap: 8 }}><View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}><Icon name="alert" color={c} /><Text variant="h2" color={c} style={{ flex: 1 }}>{heading}</Text></View><Text variant="body">{body}</Text></View>
      </Card>{extra}
    </Page>
  );
}
