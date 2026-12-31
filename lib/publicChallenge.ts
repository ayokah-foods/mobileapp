const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://appi.ayokah.co.uk/v2"
).replace(/\/+$/, "");

interface ChallengeResponse {
  nonce: string;
  expires: number;
  difficulty: number;
  signature: string;
}

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function solvePublicChallenge(): Promise<string> {
  const response = await fetch(`${API_URL}/security/challenge`, {
    method: "POST",
    credentials: "omit",
  });
  if (!response.ok) {
    throw new Error("A bot challenge could not be created.");
  }
  const challenge = (await response.json()) as ChallengeResponse;
  const prefix = "0".repeat(challenge.difficulty / 4);
  let counter = 0;
  while (counter < 2_000_000) {
    const proof = await sha256(`${challenge.nonce}${counter}`);
    if (proof.startsWith(prefix)) {
      return [
        challenge.nonce,
        challenge.expires,
        challenge.difficulty,
        counter,
        challenge.signature,
      ].join(".");
    }
    counter += 1;
  }
  throw new Error("The bot challenge could not be solved.");
}
