import { apiClient } from "@/lib/api";

export interface HeroBanner {
  id: number;
  title: string;
  subtitle: string | null;
  cta_label: string | null;
  link_url: string | null;
  image_alt: string;
  image_url: string;
  image_mobile_url: string | null;
  sort_order: number;
}

export async function getActiveHeroBanners(
  signal?: AbortSignal,
): Promise<HeroBanner[]> {
  const { data } = await apiClient.get<HeroBanner[]>("/hero-banners/active", {
    signal,
  });
  return data;
}
