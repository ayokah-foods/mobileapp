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

export interface EligiblePromotion {
  id: number;
  promo_code: string;
  description: string | null;
  discount_type: PromotionDiscountType;
  discount_value: number;
  minimum_subtotal: number;
  starts_at: string;
  ends_at: string;
  listing_ids: number[];
}

export interface PromotionPreview {
  promo_code: string;
  discount_amount: number;
  eligible_subtotal: number;
  currency: "GBP";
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

export interface PromotionRedemption {
  id: number;
  promotion_id: number;
  campaign_name: string;
  customer_email: string;
  user_id: number | null;
  promo_code: string;
  discount_amount: number;
  currency: string;
  order_id: number | null;
  redeemed_at: string;
}

export interface PromotionRedemptionsPage {
  items: PromotionRedemption[];
  total: number;
  limit: number;
  offset: number;
}

export async function fetchSellerPromotions(): Promise<PromotionCampaign[]> {
  const { data } = await apiClient.get<PromotionCampaign[]>("/promotions");
  return data;
}

export async function fetchEligiblePromotions(
  listingIds: number[],
): Promise<EligiblePromotion[]> {
  const { data } = await apiClient.post<EligiblePromotion[]>(
    "/promotions/eligible",
    { listing_ids: listingIds },
  );
  return data;
}

export async function previewPromotion(
  promoCode: string,
  items: {
    listing_id: number;
    quantity: number;
    selected_attributes: Record<string, string>;
  }[],
): Promise<PromotionPreview> {
  const { data } = await apiClient.post<PromotionPreview>(
    "/promotions/preview",
    { promo_code: promoCode, items },
  );
  return data;
}

export async function fetchSellerPromotionRedemptions(
  limit = 50,
  offset = 0,
): Promise<PromotionRedemptionsPage> {
  const { data } = await apiClient.get<PromotionRedemptionsPage>(
    "/promotions/redemptions",
    { params: { limit, offset } },
  );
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
