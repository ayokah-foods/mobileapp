import "server-only";

import { cacheLife } from "next/cache";
import type { HomepageFeedRow } from "@/services/listings";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://appi.ayokah.co.uk/v2"
).replace(/\/+$/, "");
const HOMEPAGE_CACHE_SECONDS = 20 * 60 * 60;

export async function getCachedHomepageFeed(
  countryCode: string,
): Promise<HomepageFeedRow[]> {
  "use cache";
  cacheLife({
    stale: HOMEPAGE_CACHE_SECONDS,
    revalidate: HOMEPAGE_CACHE_SECONDS,
    expire: HOMEPAGE_CACHE_SECONDS,
  });

  const response = await fetch(`${API_BASE_URL}/listings/homepage`, {
    headers: { "x-vercel-ip-country": countryCode },
  });
  if (!response.ok) {
    throw new Error(`Could not load the homepage feed (${response.status}).`);
  }
  const data = (await response.json()) as { rows: HomepageFeedRow[] };
  return data.rows;
}
