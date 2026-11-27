import { Capacitor } from "@capacitor/core";

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  country_code?: string;
}

const SESSION_KEY = "ayokah_auth_session";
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
  return (
    typeof value === "object" &&
    value !== null &&
    "access_token" in value &&
    typeof value.access_token === "string" &&
    "refresh_token" in value &&
    typeof value.refresh_token === "string" &&
    "token_type" in value &&
    value.token_type === "bearer" &&
    (!("country_code" in value) || typeof value.country_code === "string")
  );
}

export async function saveAuthSession(session: AuthSession): Promise<void> {
  if (!session.access_token || !session.refresh_token) {
    throw new Error("The authentication response did not include both tokens.");
  }

  if (isNativeApp()) {
    const { SecureStorage } = await import(
      "@aparajita/capacitor-secure-storage"
    );
    await SecureStorage.set(SESSION_KEY, JSON.stringify(session));
    return;
  }

  browserSession = session;
}

export async function getAuthSession(): Promise<AuthSession | null> {
  if (!isNativeApp()) return browserSession;

  const { SecureStorage } = await import(
    "@aparajita/capacitor-secure-storage"
  );
  return parseSession(await SecureStorage.get(SESSION_KEY));
}

export async function getAccessToken(): Promise<string | null> {
  const session = await getAuthSession();
  return session?.access_token ?? null;
}

export async function clearAuthSession(): Promise<void> {
  browserSession = null;
  if (!isNativeApp()) return;

  const { SecureStorage } = await import(
    "@aparajita/capacitor-secure-storage"
  );
  await SecureStorage.remove(SESSION_KEY);
}
