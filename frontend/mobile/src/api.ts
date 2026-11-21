import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "./config";

const TOKEN_KEY = "agent_token";

const web = () => (globalThis as any).localStorage;

export const getToken = async (): Promise<string | null> => {
  try {
    if (Platform.OS === "web") return web().getItem(TOKEN_KEY);
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch (e) {
    console.warn("[API] Impossible de lire le jeton :", e);
    return null;
  }
};

export const saveToken = async (token: string) => {
  try {
    if (Platform.OS === "web") {
      web().setItem(TOKEN_KEY, token);
    } else {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
    }
    console.log("[API] Jeton sauvegardé correctement");
  } catch (e) {
    console.error("[API] Échec sauvegarde jeton :", e);
    throw e;
  }
};

export const clearToken = async () => {
  try {
    if (Platform.OS === "web") web().removeItem(TOKEN_KEY);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch (e) {
    console.warn("[API] clearToken :", e);
  }
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type Options = { method?: string; body?: unknown; auth?: boolean };

const isFormData = (value: unknown): value is FormData =>
  typeof FormData !== "undefined" && value instanceof FormData;

const sendNativeFormData = (
  url: string,
  method: string,
  headers: Record<string, string>,
  body: FormData
) => new Promise<{ status: number; text: string }>((resolve, reject) => {
  const request = new XMLHttpRequest();
  request.open(method, url);
  request.timeout = 15000;
  Object.entries(headers).forEach(([name, value]) => request.setRequestHeader(name, value));
  request.onload = () => resolve({ status: request.status, text: request.responseText });
  request.onerror = () => reject(new Error("Network request failed"));
  request.ontimeout = () => reject(new Error("Network request timed out"));
  request.onabort = () => reject(new Error("Network request aborted"));
  request.send(body);
});

export async function api<T = any>(path: string, options: Options = {}): Promise<T> {
  const { method = "GET", body, auth = true } = options;
  const formData = isFormData(body);

  if (!API_URL) {
    throw new ApiError(
      "Adresse API introuvable. Démarrez l’application avec Expo sur le même réseau que le serveur, ou définissez EXPO_PUBLIC_API_URL.",
      0
    );
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-App-Language": (await AsyncStorage.getItem("collecta-language")) === "fr" ? "fr" : "mg",
  };
  if (!formData) headers["Content-Type"] = "application/json";

  if (auth) {
    const token = await getToken();
    console.log(`[API] ${path} — jeton présent :`, !!token);
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    } else {
      console.warn("[API] Aucun jeton trouvé → appel sans authentification");
    }
  }

  let status: number;
  let responseText: string;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    console.log(`[API] ${method} ${API_URL}${path}`);
    if (formData && Platform.OS !== "web") {
      const response = await sendNativeFormData(
        `${API_URL}${path}`,
        method,
        headers,
        body
      );
      status = response.status;
      responseText = response.text;
    } else {
      const controller = new AbortController();
      timer = setTimeout(() => controller.abort(), 15000);
      const requestBody: BodyInit | undefined = formData
        ? body
        : body
          ? JSON.stringify(body)
          : undefined;
      const response = await fetch(`${API_URL}${path}`, {
        method,
        headers,
        body: requestBody,
        signal: controller.signal,
      });
      status = response.status;
      responseText = await response.text();
    }
  } catch (err: unknown) {
    console.error(
      "[API] Échec réseau :",
      err instanceof Error ? err.message : err
    );
    throw new ApiError(
      "Le serveur ne répond pas. Vérifiez le Wi-Fi et l'adresse API.",
      0
    );
  } finally {
    if (timer) clearTimeout(timer);
  }

  let data: any = {};
  try {
    data = JSON.parse(responseText);
  } catch {
    data = {};
  }

  if (status < 200 || status >= 300) {
    const validationErrors = data?.errors;
    const firstValidationError = validationErrors && typeof validationErrors === "object"
      ? Object.values(validationErrors)
        .flatMap((messages: unknown) => Array.isArray(messages) ? messages : [messages])
        .find((message: unknown): message is string => typeof message === "string")
      : undefined;
    console.log("[API ERREUR]", {
      path,
      status,
      message: data?.message ?? JSON.stringify(data),
    });
    throw new ApiError(
      firstValidationError ?? data?.message ?? `Erreur serveur (${status})`,
      status
    );
  }

  return data as T;
}
