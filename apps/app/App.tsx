import { NavigationContainer } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "./src/auth";
import { I18nProvider } from "./src/i18n";
import RoleNavigator from "./src/navigation/RoleNavigator";
import LoginScreen from "./src/screens/LoginScreen";
import { ThemeProvider } from "./src/theme";

// Logged out -> C2 login. Logged in -> the role's own navigator (role from the server).
function Root() {
  const { session, ready } = useAuth();
  if (!ready) return null; // splash (C1) stays up while the session is re-checked
  return session ? <NavigationContainer><RoleNavigator /></NavigationContainer> : <LoginScreen />;
}
export default function App() {
  return (
    <SafeAreaProvider><ThemeProvider><I18nProvider><AuthProvider>
      <Root /><StatusBar style="auto" />
    </AuthProvider></I18nProvider></ThemeProvider></SafeAreaProvider>
  );
}
