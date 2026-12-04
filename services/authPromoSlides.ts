import { apiClient } from "@/lib/api";

export interface AuthPromoSlide {
  id: number;
  title: string;
  description: string | null;
  image_alt: string;
  image_url: string;
  image_mobile_url: string | null;
  sort_order: number;
  is_visible: boolean;
}

export async function getActiveAuthPromoSlides(
  signal?: AbortSignal,
): Promise<AuthPromoSlide[]> {
  const { data } = await apiClient.get<AuthPromoSlide[]>(
    "/auth-promo-slides/active",
    { signal },
  );
  return data;
}
