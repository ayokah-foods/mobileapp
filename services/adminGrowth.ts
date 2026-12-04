import { apiClient } from "@/lib/api";
import {
  uploadCloudinaryImage,
  type UploadTransferProgress,
} from "@/services/cloudinaryUploads";

export interface AdminGrowthPage<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface AdminGrowthParams {
  limit: number;
  offset: number;
  search?: string;
  status?: string;
  rating?: number;
}

export interface AdminPromotionListing {
  id: number;
  title: string;
}

export interface AdminPromotionCampaign {
  id: number;
  campaign_name: string;
  campaign_type: "promo_code";
  promo_code: string;
  description: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  minimum_subtotal: number;
  max_redemptions: number | null;
  starts_at: string;
  ends_at: string;
  is_enabled: boolean;
  listings: AdminPromotionListing[];
  redeemed_count: number;
  redemption_record_count: number;
  created_at: string;
  shop_id: number;
  shop_name: string;
  currency: string;
  owner_id: number;
  owner_name: string;
  owner_email: string;
}

export interface AdminPromotionPayload {
  shop_id: number;
  campaign_name: string;
  campaign_type: "promo_code";
  promo_code: string;
  description: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  minimum_subtotal: number;
  max_redemptions: number | null;
  starts_at: string;
  ends_at: string;
  is_enabled: boolean;
  listing_ids: number[];
}

export interface AdminPromotionRedemption {
  id: number;
  promotion_id: number;
  campaign_name: string;
  shop_name: string;
  customer_email: string;
  user_id: number | null;
  promo_code: string;
  discount_amount: number;
  currency: string;
  status: "reserved" | "redeemed" | "released";
  order_id: number | null;
  order_reference: string | null;
  reserved_at: string;
  expires_at: string;
  redeemed_at: string | null;
}

export interface AdminReview {
  id: number;
  shop_id: number;
  shop_name: string;
  listing_id: number;
  listing_title: string;
  listing_slug: string;
  customer_id: number;
  customer_name: string;
  customer_email: string;
  rating: number;
  comment: string | null;
  images: string[];
  reply: string | null;
  replied_at: string | null;
  order_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface AdminShopOption {
  id: number;
  owner_id: number;
  name: string;
  owner_name: string;
  owner_email: string;
  status: string;
  shop_type: string;
}

export interface AdminListingOption {
  id: number;
  title: string;
  shop_name: string;
  status: string;
  regular_price: number;
  sales_price: number | null;
  currency: string;
}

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
  is_visible: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
}

export type HeroBannerPayload = Omit<
  HeroBanner,
  "id" | "created_at" | "updated_at"
>;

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
  created_at: string;
  updated_at: string;
}

export type AnnouncementBannerPayload = Omit<
  AnnouncementBanner,
  "id" | "created_at" | "updated_at"
>;

export interface AuthPromoSlide {
  id: number;
  title: string;
  description: string | null;
  image_alt: string;
  image_url: string;
  image_mobile_url: string | null;
  sort_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

export type AuthPromoSlidePayload = Omit<
  AuthPromoSlide,
  "id" | "created_at" | "updated_at" | "image_alt"
>;

export async function fetchAdminGrowthPage<T>(
  path: string,
  params: AdminGrowthParams,
) {
  const { data } = await apiClient.get<AdminGrowthPage<T>>(
    `/admin/growth/${path}`,
    {
      params: {
        ...params,
        search: params.search || undefined,
        status: params.status || undefined,
        rating: params.rating,
      },
    },
  );
  return data;
}

export async function fetchAdminPromotionCampaigns(
  params: AdminGrowthParams,
) {
  return fetchAdminGrowthPage<AdminPromotionCampaign>("promotions", params);
}

export async function createAdminPromotionCampaign(
  payload: AdminPromotionPayload,
) {
  const { data } = await apiClient.post<AdminPromotionCampaign>(
    "/admin/growth/promotions",
    payload,
  );
  return data;
}

export async function updateAdminPromotionCampaign(
  id: number,
  payload: AdminPromotionPayload,
) {
  const { data } = await apiClient.put<AdminPromotionCampaign>(
    `/admin/growth/promotions/${id}`,
    payload,
  );
  return data;
}

export async function setAdminPromotionEnabled(id: number, isEnabled: boolean) {
  const { data } = await apiClient.patch<AdminPromotionCampaign>(
    `/admin/growth/promotions/${id}/enabled`,
    { is_enabled: isEnabled },
  );
  return data;
}

export async function deleteAdminPromotionCampaign(id: number) {
  await apiClient.delete(`/admin/growth/promotions/${id}`);
}

export async function fetchAdminPromotionRedemptions(
  params: AdminGrowthParams,
) {
  return fetchAdminGrowthPage<AdminPromotionRedemption>("redemptions", params);
}

export async function fetchAdminReviews(params: AdminGrowthParams) {
  return fetchAdminGrowthPage<AdminReview>("reviews", params);
}

export async function deleteAdminReview(id: number) {
  await apiClient.delete(`/admin/growth/reviews/${id}`);
}

export async function fetchAdminGrowthShops(search?: string) {
  const { data } = await apiClient.get<AdminGrowthPage<AdminShopOption>>(
    "/admin/people/shops",
    { params: { limit: 100, offset: 0, search: search || undefined } },
  );
  return data;
}

export async function fetchAdminSellerListings(
  ownerId: number,
  limit = 100,
  offset = 0,
) {
  const { data } = await apiClient.get<AdminGrowthPage<AdminListingOption>>(
    `/admin/people/sellers/${ownerId}/listings`,
    { params: { limit, offset } },
  );
  return data;
}

const CREATIVE_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/avif",
]);

type CreativeType = "hero-banners" | "announcement-banners" | "auth-promo-slides";
type CreativeVariant = "desktop" | "mobile";

export async function uploadAdminGrowthImage(
  type: CreativeType,
  variant: CreativeVariant,
  file: File,
  onProgress?: (progress: UploadTransferProgress) => void,
) {
  const folderName: Record<CreativeType, string> = {
    "hero-banners": "hero-banners",
    "announcement-banners": "announcement-banners",
    "auth-promo-slides": "auth-promo-slides",
  };
  return uploadCloudinaryImage(file, {
    folder: `ayokah/${folderName[type]}/${variant}`,
    signatureEndpoint: `/${type}/upload-signature`,
    signatureParams: { variant },
    allowedMimeTypes: CREATIVE_IMAGE_TYPES,
    maxBytes: 8 * 1024 * 1024,
    invalidTypeMessage:
      "Choose a JPG, PNG, WebP, HEIC, HEIF, or AVIF image.",
    oversizeMessage: "Images must be no larger than 8 MB.",
    onUploadProgress: onProgress,
  });
}

async function setCreativeVisibility(
  type: CreativeType,
  id: number,
  isVisible: boolean,
) {
  const { data } = await apiClient.patch(`/${type}/${id}/visibility`, {
    is_visible: isVisible,
  });
  return data;
}

async function deleteCreative(type: CreativeType, id: number) {
  await apiClient.delete(`/${type}/${id}`);
}

export const adminHeroBanners = {
  list: async () => (await apiClient.get<HeroBanner[]>("/hero-banners")).data,
  create: async (payload: HeroBannerPayload) =>
    (await apiClient.post<HeroBanner>("/hero-banners", payload)).data,
  update: async (id: number, payload: HeroBannerPayload) =>
    (await apiClient.put<HeroBanner>(`/hero-banners/${id}`, payload)).data,
  setVisibility: (id: number, isVisible: boolean) =>
    setCreativeVisibility("hero-banners", id, isVisible),
  delete: (id: number) => deleteCreative("hero-banners", id),
};

export const adminAnnouncementBanners = {
  list: async () =>
    (await apiClient.get<AnnouncementBanner[]>("/announcement-banners")).data,
  create: async (payload: AnnouncementBannerPayload) =>
    (await apiClient.post<AnnouncementBanner>("/announcement-banners", payload))
      .data,
  update: async (id: number, payload: AnnouncementBannerPayload) =>
    (
      await apiClient.put<AnnouncementBanner>(
        `/announcement-banners/${id}`,
        payload,
      )
    ).data,
  setVisibility: (id: number, isVisible: boolean) =>
    setCreativeVisibility("announcement-banners", id, isVisible),
  delete: (id: number) => deleteCreative("announcement-banners", id),
};

export const adminAuthPromoSlides = {
  list: async () =>
    (await apiClient.get<AuthPromoSlide[]>("/auth-promo-slides")).data,
  create: async (payload: AuthPromoSlidePayload) =>
    (await apiClient.post<AuthPromoSlide>("/auth-promo-slides", payload)).data,
  update: async (id: number, payload: AuthPromoSlidePayload) =>
    (
      await apiClient.put<AuthPromoSlide>(`/auth-promo-slides/${id}`, payload)
    ).data,
  setVisibility: (id: number, isVisible: boolean) =>
    setCreativeVisibility("auth-promo-slides", id, isVisible),
  delete: (id: number) => deleteCreative("auth-promo-slides", id),
};
