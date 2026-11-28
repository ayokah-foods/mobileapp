import { apiClient } from "@/lib/api";

export type PromotionDiscountType = "percentage" | "fixed";

export interface PromotionListing {
  id: number;
  title: string;
}

export interface PromotionCampaign {
  id: number;
  campaign_name: string;
  campaign_type: "promo_code";
  promo_code: string;
  description: string | null;
  discount_type: PromotionDiscountType;
  discount_value: number;
  minimum_subtotal: number;
  max_redemptions: number | null;
  starts_at: string;
  ends_at: string;
  is_enabled: boolean;
  listings: PromotionListing[];
  redeemed_count: number;
  created_at: string;
}

export interface PromotionCampaignPayload {
  campaign_name: string;
  campaign_type: "promo_code";
  promo_code: string;
  description: string | null;
  discount_type: PromotionDiscountType;
  discount_value: number;
  minimum_subtotal: number;
  max_redemptions: number | null;
  starts_at: string;
  ends_at: string;
  is_enabled: boolean;
  listing_ids: number[];
}

export async function fetchSellerPromotions(): Promise<PromotionCampaign[]> {
  const { data } = await apiClient.get<PromotionCampaign[]>("/promotions");
  return data;
}

export async function createSellerPromotion(
  payload: PromotionCampaignPayload,
): Promise<PromotionCampaign> {
  const { data } = await apiClient.post<PromotionCampaign>("/promotions", payload);
  return data;
}

export async function updateSellerPromotion(
  campaignId: number,
  payload: PromotionCampaignPayload,
): Promise<PromotionCampaign> {
  const { data } = await apiClient.put<PromotionCampaign>(
    `/promotions/${campaignId}`,
    payload,
  );
  return data;
}
