import { apiClient } from "@/lib/api";

export interface AnnouncementBanner {
  id: number;
  headline: string;
  headline_highlight: string;
  message: string;
  cta_label: string;
  cta_url: string;
  image_url: string | null;
  image_mobile_url: string | null;
  is_visible: boolean;
}

export async function getActiveAnnouncementBanner(): Promise<AnnouncementBanner | null> {
  const response = await apiClient.get<AnnouncementBanner | null>(
    "/announcement-banners/active",
  );
  return response.data;
}
