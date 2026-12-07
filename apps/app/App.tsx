import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from "@expo-google-fonts/inter";
import { NotoNaskhArabic_400Regular, NotoNaskhArabic_600SemiBold, NotoNaskhArabic_700Bold } from "@expo-google-fonts/noto-naskh-arabic";
import { NotoNastaliqUrdu_700Bold } from "@expo-google-fonts/noto-nastaliq-urdu";
import { Baloo2_800ExtraBold } from "@expo-google-fonts/baloo-2";
import { Inter_500Medium } from "@expo-google-fonts/inter";
import { NavigationContainer } from "@react-navigation/native";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "./src/auth";
import { I18nProvider, useI18n } from "./src/i18n";
import LanguageScreen from "./src/screens/LanguageScreen";
import RoleNavigator from "./src/navigation/RoleNavigator";
import SignUp from "./src/screens/SignUp";
import { useState } from "react";
import LoginScreen from "./src/screens/LoginScreen";
import { ThemeProvider, useTheme } from "./src/theme";
import { OfflineBar, ToastProvider } from "./src/ui/banners";

// Logged out -> C2 login. Logged in -> the role's own navigator (role from the server).
function Root() {
  const { session, ready } = useAuth(); const { colors, isDark } = useTheme(); const { chosen } = useI18n(); const [signup, setSignup] = useState(false);
  if (!ready || chosen === undefined) return null; // splash (C1) stays up while the session is re-checked
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {session && <OfflineBar />}
      {!chosen && !session ? <LanguageScreen onChosen={() => {}} /> : session ? <NavigationContainer><RoleNavigator /></NavigationContainer> : signup ? <SignUp onBack={() => setSignup(false)} /> : <LoginScreen onSignUp={() => setSignup(true)} />}
      <StatusBar style={isDark ? "light" : "dark"} />
    </View>
  );
}
export default function App() {
  // Fonts are bundled (no runtime Google Fonts call).
  const [loaded] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold, NotoNaskhArabic_400Regular, NotoNaskhArabic_600SemiBold, NotoNaskhArabic_700Bold, NotoNastaliqUrdu_700Bold, Baloo2_800ExtraBold, Inter_500Medium });
  if (!loaded) return null;
  return (
    <SafeAreaProvider><ThemeProvider><I18nProvider><AuthProvider><ToastProvider>
      <Root />
    </ToastProvider></AuthProvider></I18nProvider></ThemeProvider></SafeAreaProvider>
  );
}
