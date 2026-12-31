import axios from "axios";
import { Capacitor } from "@capacitor/core";
import {
  clearAuthSession,
  getAccessToken,
  getAuthSession,
  saveAuthSession,
  type AuthSession,
} from "@/services/authSession";
import { solvePublicChallenge } from "@/lib/publicChallenge";

declare module "axios" {
  interface AxiosRequestConfig {
    _skipCountryCodeFallback?: boolean;
    _directPublicGet?: boolean;
    _challengeRetried?: boolean;
  }

  interface InternalAxiosRequestConfig {
    _authRetried?: boolean;
    _skipCountryCodeFallback?: boolean;
    _directPublicGet?: boolean;
    _challengeRetried?: boolean;
  }
}

const RAW_API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://appi.ayokah.co.uk/v2";
const BROWSER_API_URL = "/api";

function isNativeApp(): boolean {
  return typeof window !== "undefined" && Capacitor.isNativePlatform();
}

function usesBrowserCookies(): boolean {
  return typeof window !== "undefined" && !Capacitor.isNativePlatform();
}

function isPublicBrowserGet(config: {
  method?: string;
  url?: string;
}): boolean {
  if (config.method?.toLowerCase() !== "get" || !config.url) return false;
  const url = config.url.split("?")[0];

  if (
    url === "/listings/seller/my-listings" ||
    url.startsWith("/listings/bulk-upload")
  ) {
    return false;
  }
  if (url.startsWith("/listings")) return true;

  if (url === "/categories/admin" || url.startsWith("/categories/admin/")) {
    return false;
  }
  if (url.startsWith("/categories")) return true;

  if (url === "/attributes/admin" || url.startsWith("/attributes/admin/")) {
    return false;
  }
  if (url.startsWith("/attributes")) return true;

  if (url.startsWith("/shops/me")) return false;
  if (url.startsWith("/shops/")) return true;

  return (
    url === "/countries" ||
    url === "/countries/device-country" ||
    url.startsWith("/search-suggestions") ||
    url === "/hero-banners/active" ||
    url === "/auth-promo-slides/active" ||
    url === "/announcement-banners/active"
  );
}

export const apiClient = axios.create({
  baseURL:
    typeof window !== "undefined" && !Capacitor.isNativePlatform()
      ? BROWSER_API_URL
      : RAW_API_URL.replace(/\/+$/, ""),
  timeout: 15000,
  headers: {
    Accept: "*/*",
  },
});

let refreshInFlight: Promise<AuthSession> | null = null;

export function shouldBypassSessionAuth(url: string | undefined): boolean {
  return (
    url?.startsWith("/auth/") === true &&
    url !== "/auth/session" &&
    url !== "/auth/refresh-token/chat-device" &&
    url !== "/auth/push-subscriptions" &&
    url !== "/auth/become-seller"
  );
}

export function getDeviceCountryCode(): string | undefined {
  if (typeof navigator === "undefined") return undefined;
  for (const language of navigator.languages ?? [navigator.language]) {
    try {
      const region = new Intl.Locale(language).maximize().region;
      if (region && /^[A-Z]{2}$/.test(region)) return region;
    } catch {
      const region = language.split("-")[1]?.toUpperCase();
      if (region && /^[A-Z]{2}$/.test(region)) return region;
    }
  }
  return undefined;
}

apiClient.interceptors.request.use(async (config) => {
  if (usesBrowserCookies() && isPublicBrowserGet(config)) {
    config._directPublicGet = true;
    config.baseURL = RAW_API_URL.replace(/\/+$/, "");
    config.withCredentials = false;
    config._skipCountryCodeFallback = true;
    config.headers.delete("X-Auth-Transport");
    config.headers.set(
      "X-Ayokah-Client-Signals",
      navigator.webdriver ? "automation=true" : "automation=false",
    );
    return config;
  }

  if (usesBrowserCookies()) {
    config.withCredentials = true;
    config.headers.set("X-Auth-Transport", "cookie");
    if (config.url?.startsWith("/visitors")) {
      config.headers.set(
        "X-Ayokah-Client-Signals",
        navigator.webdriver ? "automation=true" : "automation=false",
      );
    }
  }

  if (shouldBypassSessionAuth(config.url)) return config;

  if (
    !config._skipCountryCodeFallback &&
    !config.headers.has("X-Country-Code")
  ) {
    let session: AuthSession | null = null;
    try {
      session = await getAuthSession();
    } catch {
      // Device locale still provides a display-country fallback.
    }
    const countryCode =
      session?.country_code?.toUpperCase() ?? getDeviceCountryCode();
    if (countryCode) config.headers.set("X-Country-Code", countryCode);
  }

  if (isNativeApp()) {
    const accessToken = await getAccessToken();
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 429 &&
      error.response?.data?.detail === "challenge_required" &&
      error.config &&
      !error.config._challengeRetried
    ) {
      error.config._challengeRetried = true;
      const challenge = await solvePublicChallenge();
      error.config.headers.set("X-Ayokah-Challenge", challenge);
      return apiClient.request(error.config);
    }
    if (
      !axios.isAxiosError(error) ||
      error.response?.status !== 401 ||
      !error.config ||
      error.config._authRetried ||
      error.config._directPublicGet ||
      shouldBypassSessionAuth(error.config.url) ||
      error.config.url === "/auth/refresh-token" ||
      error.config.url === "/auth/refresh-token/chat-device"
    ) {
      return Promise.reject(error);
    }

    error.config._authRetried = true;
    try {
      if (!refreshInFlight) {
        refreshInFlight = (async () => {
          const currentSession = await getAuthSession();
          if (isNativeApp()) {
            if (!currentSession?.refresh_token) {
              throw new Error("Your session has expired. Please sign in again.");
            }
            const { data } = await apiClient.post<AuthSession>(
              "/auth/refresh-token",
              { refresh_token: currentSession.refresh_token },
            );
            const refreshedSession = { ...currentSession, ...data };
            await saveAuthSession(refreshedSession);
            return refreshedSession;
          }

          const { data } = await apiClient.post<AuthSession>(
            "/auth/refresh-token",
            currentSession?.refresh_token
              ? { refresh_token: currentSession.refresh_token }
              : undefined,
          );
          await saveAuthSession(data);
          return data;
        })();
      }

      const session = await refreshInFlight;
      if (isNativeApp() && session.access_token) {
        error.config.headers.Authorization = `Bearer ${session.access_token}`;
      }
      return await apiClient.request(error.config);
    } catch (refreshError) {
      if (
        axios.isAxiosError(refreshError) &&
        [401, 403].includes(refreshError.response?.status ?? 0)
      ) {
        await clearAuthSession();
      }
      return Promise.reject(refreshError);
    } finally {
      refreshInFlight = null;
    }
  },
);
