import Constants from "expo-constants";
import { Platform } from "react-native";

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
const expoHostUri = Constants.expoConfig?.hostUri;

const expoHost = (() => {
  if (!expoHostUri) return null;

  try {
    const uri = expoHostUri.includes("://")
      ? expoHostUri
      : `http://${expoHostUri}`;
    return new URL(uri).hostname;
  } catch {
    return null;
  }
})();

export const API_URL =
  configuredApiUrl ||
  (Platform.OS === "web"
    ? "http://localhost:8000"
    : expoHost
      ? `http://${expoHost}:8000`
      : null);
