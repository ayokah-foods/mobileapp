import { Capacitor } from "@capacitor/core";

export interface AuthSession {
  access_token?: string;
  refresh_token?: string;
  token_type?: "bearer";
  country_code?: string;
  user?: {
    id?: number;
    name: string;
    email: string;
    role: string;
  };
}

const SESSION_KEY = "ayokah_auth_session";
export const AUTH_SESSION_CLEARED_EVENT = "ayokah:auth-session-cleared";
export const AUTH_SESSION_UPDATED_EVENT = "ayokah:auth-session-updated";
let browserSession: AuthSession | null = null;

function isNativeApp(): boolean {
  return typeof window !== "undefined" && Capacitor.isNativePlatform();
}

function parseSession(value: unknown): AuthSession | null {
  if (value === null) return null;
  if (typeof value !== "string") {
    throw new Error("Stored authentication session has an invalid format.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch (error) {
    throw new Error("Stored authentication session is corrupted.", {
      cause: error,
    });
  }

  if (!isAuthSession(parsed)) {
    throw new Error("Stored authentication session is incomplete.");
  }

  return parsed;
}

function isAuthSession(value: unknown): value is AuthSession {
  if (typeof value !== "object" || value === null) return false;

  const hasAccessToken = "access_token" in value;
  const hasRefreshToken = "refresh_token" in value;
  const hasTokenPair =
    hasAccessToken &&
    hasRefreshToken &&
    typeof value.access_token === "string" &&
    typeof value.refresh_token === "string" &&
    "token_type" in value &&
    value.token_type === "bearer";
  const hasUserOnly =
    !hasAccessToken &&
    !hasRefreshToken &&
    "user" in value &&
    isAuthSessionUser(value.user);

  return (
    (hasTokenPair || hasUserOnly) &&
    (!("country_code" in value) || typeof value.country_code === "string")
  );
}

function isAuthSessionUser(
  value: unknown,
): value is NonNullable<AuthSession["user"]> {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    "email" in value &&
    typeof value.email === "string" &&
    "role" in value &&
    typeof value.role === "string"
  );
}

export async function saveAuthSession(session: AuthSession): Promise<void> {
  if (isNativeApp()) {
    if (!session.access_token || !session.refresh_token) {
      throw new Error(
        "The authentication response did not include both tokens.",
      );
    }

    const { SecureStorage } = await import(
      "@aparajita/capacitor-secure-storage"
    );
    await SecureStorage.set(SESSION_KEY, JSON.stringify(session));
    window.dispatchEvent(new Event(AUTH_SESSION_UPDATED_EVENT));
    return;
  }

  if (typeof window === "undefined") {
    throw new Error(
      "Authentication sessions can only be saved in a browser or native app.",
    );
  }
  if (!session.user) {
    throw new Error("The authentication response did not include user details.");
  }

  browserSession = {
    ...(session.country_code ? { country_code: session.country_code } : {}),
    user: {
      ...(session.user.id ? { id: session.user.id } : {}),
      name: session.user.name,
      email: session.user.email,
      role: session.user.role,
    },
  };
  window.localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event(AUTH_SESSION_UPDATED_EVENT));
}

export async function getAuthSession(): Promise<AuthSession | null> {
  if (isNativeApp()) {
    const { SecureStorage } = await import(
      "@aparajita/capacitor-secure-storage"
    );
    return parseSession(await SecureStorage.get(SESSION_KEY));
  }
  if (typeof window === "undefined") return null;
  if (browserSession) return browserSession;
  return parseSession(window.localStorage.getItem(SESSION_KEY));
}

export async function getAccessToken(): Promise<string | null> {
  if (!isNativeApp()) return null;
  const session = await getAuthSession();
  return session?.access_token ?? null;
}

export async function clearAuthSession(): Promise<void> {
  if (isNativeApp()) {
    const { SecureStorage } = await import(
      "@aparajita/capacitor-secure-storage"
    );
    await SecureStorage.remove(SESSION_KEY);
  } else if (typeof window !== "undefined") {
    browserSession = null;
    window.localStorage.removeItem(SESSION_KEY);
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_SESSION_CLEARED_EVENT));
  }
}
