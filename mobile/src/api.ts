import Constants from 'expo-constants';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/* ---------- Cihaz deposu (telefonda şifreli SecureStore, web önizlemede localStorage) ---------- */

export const storage = {
  get: async (key: string): Promise<string | null> =>
    Platform.OS === 'web' ? globalThis.localStorage?.getItem(key) ?? null : SecureStore.getItemAsync(key),
  set: async (key: string, value: string) =>
    Platform.OS === 'web' ? globalThis.localStorage?.setItem(key, value) : SecureStore.setItemAsync(key, value),
  remove: async (key: string) =>
    Platform.OS === 'web' ? globalThis.localStorage?.removeItem(key) : SecureStore.deleteItemAsync(key),
};

/* ---------- Sunucu adresi ---------- */

/**
 * Varsayılan API adresi: geliştirmede Expo'nun çalıştığı bilgisayarın IP'si, port 3001.
 * (Telefon ve bilgisayar aynı Wi-Fi'de olmalı.) EXPO_PUBLIC_API_URL ile ya da giriş ekranından değiştirilebilir.
 */
export function defaultServerUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  if (Platform.OS === 'web' && typeof window !== 'undefined') return `http://${window.location.hostname}:3001`;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host ?? 'localhost'}:3001`;
}

let serverUrl = defaultServerUrl();
let token: string | null = null;

export const getServerUrl = () => serverUrl;
export const setServerUrl = (url: string) => {
  serverUrl = url.replace(/\/+$/, '');
};
export const getToken = () => token;
export const setToken = (t: string | null) => {
  token = t;
};

/** Bu cihazın kimliği: kendi yaptığımız değişikliklerin canlı bildirimini yok saymak için */
export const CLIENT_ID = `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${serverUrl}/api${path}`, {
      method: options.method ?? 'GET',
      headers: {
        'X-Client-Type': 'mobile',
        'X-Client-Id': CLIENT_ID,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(`Sunucuya ulaşılamadı (${serverUrl}). Telefon ve bilgisayar aynı Wi-Fi'de mi, sunucu açık mı?`, 0);
  }
  const data = (res.headers.get('content-type') ?? '').includes('json') ? await res.json() : null;
  if (!res.ok) throw new ApiError(data?.error ?? `İstek başarısız (${res.status})`, res.status);
  return data as T;
}
