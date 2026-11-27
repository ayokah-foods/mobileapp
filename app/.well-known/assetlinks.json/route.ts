import { CAPACITOR_APP_ID } from "@/lib/nativeAppLinks";

export async function GET() {
  const configuredFingerprints = process.env.ANDROID_SIGNING_CERT_SHA256
    ?.split(",")
    .map((fingerprint) => fingerprint.replaceAll(":", "").trim().toUpperCase())
    .filter(Boolean);

  if (
    !configuredFingerprints?.length ||
    configuredFingerprints.some((fingerprint) => !/^[A-F0-9]{64}$/.test(fingerprint))
  ) {
    return Response.json(
      {
        error:
          "Set ANDROID_SIGNING_CERT_SHA256 to one or more valid SHA-256 signing certificate fingerprints.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  return Response.json(
    [
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: CAPACITOR_APP_ID,
          sha256_cert_fingerprints: configuredFingerprints.map((fingerprint) =>
            fingerprint.replace(/(..)(?=.)/g, "$1:"),
          ),
        },
      },
    ],
    { headers: { "Cache-Control": "no-store" } },
  );
}
