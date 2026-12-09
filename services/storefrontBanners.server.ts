import "server-only";

import { cacheLife } from "next/cache";
import type { AnnouncementBanner } from "@/services/announcementBanners";
import type { HeroBanner } from "@/services/heroBanners";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://appi.ayokah.co.uk/v2"
).replace(/\/+$/, "");

export async function getCachedActiveHeroBanners(): Promise<HeroBanner[]> {
  "use cache";
  cacheLife("minutes");

  const response = await fetch(`${API_BASE_URL}/hero-banners/active`);
  if (!response.ok) {
    throw new Error(
      `Could not load active hero banners (${response.status}).`,
    );
  }
  return (await response.json()) as HeroBanner[];
}

export async function getCachedActiveAnnouncementBanner(): Promise<AnnouncementBanner | null> {
  "use cache";
  cacheLife("minutes");

  const response = await fetch(
    `${API_BASE_URL}/announcement-banners/active`,
  );
  if (!response.ok) {
    throw new Error(
      `Could not load the active announcement banner (${response.status}).`,
    );
  }
  return (await response.json()) as AnnouncementBanner | null;
}
