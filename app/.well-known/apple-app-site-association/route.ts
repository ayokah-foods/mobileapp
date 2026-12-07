import { CAPACITOR_APP_ID } from "@/lib/nativeAppLinks";

export async function GET() {
  const teamId = process.env.APPLE_TEAM_ID?.trim();
  if (!teamId || !/^[A-Z0-9]{10}$/.test(teamId)) {
    return Response.json(
      { error: "Set a valid APPLE_TEAM_ID to enable iOS Universal Links." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  return Response.json(
    {
      applinks: {
        details: [
          {
            appIDs: [`${teamId}.${CAPACITOR_APP_ID}`],
            components: [
              { "/": "/callback/google" },
              { "/": "/callback/linkedin" },
              { "/": "/auth/google/callback" },
              { "/": "/auth/linkedin/callback" },
            ],
          },
        ],
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
