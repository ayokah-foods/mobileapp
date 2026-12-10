import "server-only";

import { cacheLife } from "next/cache";
import type { HeroBanner } from "@/services/heroBanners";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://appi.ayokah.co.uk/v2"
).replace(/\/+$/, "");

export async function getCachedActiveHeroBanners(): Promise<HeroBanner[]> {
  "use cache";
  cacheLife({ stale: 2_592_000, revalidate: 2_592_000, expire: 2_678_400 });

  const response = await fetch(`${API_BASE_URL}/hero-banners/active`);
  if (!response.ok) {
    throw new Error(
      `Could not load active hero banners (${response.status}).`,
    );
  }
  return (await response.json()) as HeroBanner[];
}
