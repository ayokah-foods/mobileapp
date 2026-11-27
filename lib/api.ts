import axios from "axios";
import {
  clearAuthSession,
  getAccessToken,
  getAuthSession,
  saveAuthSession,
  type AuthSession,
} from "@/services/authSession";

declare module "axios" {
  interface InternalAxiosRequestConfig {
    _authRetried?: boolean;
  }
}

const RAW_API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://appi.ayokah.co.uk/v2";

export const apiClient = axios.create({
  baseURL: RAW_API_URL.replace(/\/+$/, ""),
  timeout: 15000,
  headers: {
    Accept: "*/*",
  },
});

let refreshInFlight: Promise<AuthSession> | null = null;

apiClient.interceptors.request.use(async (config) => {
  if (config.url?.startsWith("/auth/")) return config;

  const accessToken = await getAccessToken();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (
      !axios.isAxiosError(error) ||
      error.response?.status !== 401 ||
      !error.config ||
      error.config._authRetried ||
      error.config.url?.startsWith("/auth/")
    ) {
      return Promise.reject(error);
    }

    error.config._authRetried = true;
    try {
      if (!refreshInFlight) {
        refreshInFlight = (async () => {
          const currentSession = await getAuthSession();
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
        })();
      }

      const session = await refreshInFlight;
      error.config.headers.Authorization = `Bearer ${session.access_token}`;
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
