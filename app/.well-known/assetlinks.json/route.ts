import { CAPACITOR_APP_ID } from "@/lib/nativeAppLinks";

const PLAY_CONSOLE_ANDROID_CERTIFICATES = [
  "5A:60:C7:71:64:12:61:1F:60:83:66:C1:3D:B5:82:5C:55:8E:AE:40:B3:AF:E9:B6:72:27:A3:F8:AB:AF:83:8D",
  "B0:A4:17:A2:4C:6A:4D:A0:36:D8:FF:A5:0A:11:62:F5:2C:E0:A9:E3:09:05:D7:A8:4E:43:69:CB:75:34:29:A1",
  "92:13:69:BF:02:44:66:6E:87:76:F7:CD:C1:F5:AB:0B:0B:CD:CF:E3:0F:D9:96:59:C1:89:31:30:01:A6:0C:23",
  "11:AE:21:07:75:51:37:75:41:68:D2:84:C1:E5:49:7F:E3:0C:AB:79:44:28:20:33:50:8F:48:38:3A:48:C0:8D",
] as const;

export async function GET() {
  const environmentFingerprints =
    process.env.ANDROID_SIGNING_CERT_SHA256?.split(",") ?? [];
  const configuredFingerprints = [
    ...PLAY_CONSOLE_ANDROID_CERTIFICATES,
    ...environmentFingerprints,
  ]
    .map((fingerprint) => fingerprint.replaceAll(":", "").trim().toUpperCase())
    .filter(Boolean)
    .filter((fingerprint, index, fingerprints) =>
      fingerprints.indexOf(fingerprint) === index
    );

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
