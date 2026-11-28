import { apiClient } from "@/lib/api";

export interface PublicShop {
  id: number;
  name: string;
  slug: string;
  headline: string | null;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  status: string;
  is_verified: boolean;
  vacation_mode: boolean;
  vacation_message: string | null;
  address_line: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postal_code: string | null;
  self_fulfillment_enabled: boolean;
  shop_type: "product" | "service";
  average_rating: number;
  review_count: number;
  total_sales_count: number;
}

export async function fetchPublicShopBySlug(
  slug: string,
): Promise<PublicShop> {
  const { data } = await apiClient.get<PublicShop>(
    `/shops/${encodeURIComponent(slug)}`,
  );
  return data;
}
