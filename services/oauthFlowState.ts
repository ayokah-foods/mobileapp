import { Capacitor } from "@capacitor/core";

export type OAuthProvider = "google" | "linkedin";

export interface OAuthFlowState {
  state: string;
  nonce?: string;
  codeVerifier?: string;
  phone?: string;
  countryIso?: string;
  acceptedTerms?: boolean;
}

function storageKey(provider: OAuthProvider): string {
  return `ayokah_oauth_flow_${provider}`;
}

function parseFlowState(value: string | null): OAuthFlowState | null {
  if (value === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch (error) {
    throw new Error("Stored OAuth state is corrupted.", { cause: error });
  }

  if (typeof parsed !== "object" || parsed === null) {
    throw new Error("Stored OAuth state is incomplete.");
  }
  if (!("state" in parsed) || typeof parsed.state !== "string") {
    throw new Error("Stored OAuth state is incomplete.");
  }
  if (
    ("nonce" in parsed &&
      parsed.nonce !== undefined &&
      typeof parsed.nonce !== "string") ||
    ("codeVerifier" in parsed &&
      parsed.codeVerifier !== undefined &&
      typeof parsed.codeVerifier !== "string") ||
    ("phone" in parsed &&
      parsed.phone !== undefined &&
      typeof parsed.phone !== "string") ||
    ("countryIso" in parsed &&
      parsed.countryIso !== undefined &&
      typeof parsed.countryIso !== "string") ||
    ("acceptedTerms" in parsed &&
      parsed.acceptedTerms !== undefined &&
      typeof parsed.acceptedTerms !== "boolean")
  ) {
    throw new Error("Stored OAuth state is incomplete.");
  }

  const flowState: OAuthFlowState = { state: parsed.state };
  if ("nonce" in parsed && typeof parsed.nonce === "string") {
    flowState.nonce = parsed.nonce;
  }
  if ("codeVerifier" in parsed && typeof parsed.codeVerifier === "string") {
    flowState.codeVerifier = parsed.codeVerifier;
  }
  if ("phone" in parsed && typeof parsed.phone === "string") {
    flowState.phone = parsed.phone;
  }
  if ("countryIso" in parsed && typeof parsed.countryIso === "string") {
    flowState.countryIso = parsed.countryIso;
  }
  if ("acceptedTerms" in parsed && typeof parsed.acceptedTerms === "boolean") {
    flowState.acceptedTerms = parsed.acceptedTerms;
  }
  return flowState;
}

export async function saveOAuthFlowState(
  provider: OAuthProvider,
  flowState: OAuthFlowState,
): Promise<void> {
  const key = storageKey(provider);
  const value = JSON.stringify(flowState);

  if (Capacitor.isNativePlatform()) {
    const { SecureStorage } = await import(
      "@aparajita/capacitor-secure-storage"
    );
    await SecureStorage.set(key, value);
    return;
  }

  window.sessionStorage.setItem(key, value);
}

export async function consumeOAuthFlowState(
  provider: OAuthProvider,
): Promise<OAuthFlowState | null> {
  const key = storageKey(provider);
  let value: string | null;

  if (Capacitor.isNativePlatform()) {
    const { SecureStorage } = await import(
      "@aparajita/capacitor-secure-storage"
    );
    const storedValue = await SecureStorage.get(key);
    if (storedValue !== null && typeof storedValue !== "string") {
      throw new Error("Stored OAuth state has an invalid format.");
    }
    value = storedValue;
    await SecureStorage.remove(key);
  } else {
    value = window.sessionStorage.getItem(key);
    window.sessionStorage.removeItem(key);
  }

  return parseFlowState(value);
}
