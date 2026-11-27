export interface RegistrationDeviceData {
  device_fingerprint: string;
  screen_resolution: string;
  time_zone: string;
  language: string;
}

const CONSENT_COOKIE = "ayokah_analytics_consent";

function hasAnalyticsConsent(): boolean {
  return document.cookie
    .split("; ")
    .some((cookie) => cookie === `${CONSENT_COOKIE}=accepted`);
}

export async function collectRegistrationDeviceData():
  Promise<RegistrationDeviceData | undefined> {
  if (typeof window === "undefined" || !hasAnalyticsConsent()) return undefined;

  try {
    const fingerprintModule = await import("@fingerprintjs/fingerprintjs");
    const fingerprintAgent = await fingerprintModule.default.load();
    const { visitorId } = await fingerprintAgent.get();

    if (!visitorId) {
      throw new Error("FingerprintJS did not return a browser identifier.");
    }

    return {
      device_fingerprint: visitorId,
      screen_resolution: `${window.screen.width}x${window.screen.height}`,
      time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      language: navigator.language,
    };
  } catch (error) {
    console.warn(
      "Optional device details could not be collected; continuing registration without them.",
      error,
    );
    return undefined;
  }
}
