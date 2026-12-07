import "@expo/metro-runtime"; // loads lazy role chunks on web
import { registerRootComponent } from "expo";
import App from "./App";
registerRootComponent(App);
