import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";

/** Camera capture. Compresses to max 1600 px, JPEG ~70 before upload (guide 7.5). Permission-denied is a first-class state. */
export function usePhoto() {
  const [uri, setUri] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);
  async function take() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { setDenied(true); return; }
    setDenied(false);
    const r = await ImagePicker.launchCameraAsync({ quality: 1 });
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    const resize = Math.max(a.width, a.height) > 1600 ? [{ resize: a.width >= a.height ? { width: 1600 } : { height: 1600 } }] : [];
    const out = await ImageManipulator.manipulateAsync(a.uri, resize, { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG });
    setUri(out.uri);
  }
  async function pick() { // gallery, for payment screenshots
    const r = await ImagePicker.launchImageLibraryAsync({ quality: 1 });
    if (r.canceled || !r.assets[0]) return;
    const out = await ImageManipulator.manipulateAsync(r.assets[0].uri, [], { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG });
    setUri(out.uri);
  }
  return { uri, denied, take, pick, reset: () => setUri(null) };
}
