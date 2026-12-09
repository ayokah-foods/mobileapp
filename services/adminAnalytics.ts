import { apiClient } from "@/lib/api";

export type AnalyticsDays = 7 | 30 | 90;

export interface AnalyticsDayPoint {
  date: string;
  count: number;
}

export interface AnalyticsBreakdown {
  label: string;
  count: number;
}

export interface AdminSearchTermTrend {
  term: string;
  searches: number;
  unmatched_searches: number;
  listing_clicks: number;
  consented_visitors: number | null;
  sellers: AdminSearchDemandSeller[];
  catalog_matches: AdminSearchDemandCatalogMatch[];
}

export interface AdminSearchDemandCatalogMatch {
  listing_id: number;
  title: string;
  slug: string;
  seller_shop_id: number;
  seller_shop_name: string;
  match_fields: ("title" | "keywords")[];
}

export interface AdminSearchDemandListing {
  listing_id: number;
  title: string;
  slug: string;
  clicks: number;
  is_active: boolean;
}

export interface AdminSearchDemandSeller {
  seller_shop_id: number;
  seller_shop_name: string;
  searches: number;
  listing_clicks: number;
  listings: AdminSearchDemandListing[];
}

export interface AdminSearchDemandSellerNotificationResponse {
  seller_shop_name: string;
  searches: number;
  listing_clicks: number;
}

export interface AdminSearchDemandAnalytics {
  days: AnalyticsDays;
  total_searches: number;
  unmatched_searches: number;
  unique_terms: number;
  listing_clicks: number;
  consented_visitors: number | null;
  daily_searches: AnalyticsDayPoint[];
  top_terms: AdminSearchTermTrend[];
}

export interface AdminVisitorAnalytics {
  days: AnalyticsDays;
  new_visitors: number;
  active_visitors: number;
  daily_consents: AnalyticsDayPoint[];
  devices: AnalyticsBreakdown[];
  countries: AnalyticsBreakdown[];
  top_pages: AdminVisitorPageTrend[];
  top_pages_total: number;
  suppressed_device_visitors: number;
  suppressed_country_visitors: number;
}

export interface AdminVisitorPageTrend {
  path: string;
  page_title: string | null;
  visits: number;
  consented_visitors: number;
  total_duration_ms: number;
}

export interface AdminWishlistListingTrend {
  listing_id: number;
  title: string;
  shop_name: string;
  wishlist_count: number;
}

export interface AdminWishlistAnalytics {
  days: AnalyticsDays;
  current_saved_items: number;
  current_wishlist_owners: number;
  retained_additions_in_period: number;
  daily_additions: AnalyticsDayPoint[];
  top_listings: AdminWishlistListingTrend[];
}

export interface AdminCartListingTrend {
  listing_id: number;
  title: string;
  shop_name: string;
  carts_with_listing: number;
  units_in_carts: number;
}

export interface AdminCheckoutFailureReason {
  stage: "payment_failed" | "payment_intent_creation_failed";
  reason_code: string;
  count: number;
}

export interface AdminCheckoutFunnel {
  cart_activity: number;
  checkout_opened: number;
  checkout_initialized: number;
  payment_intent_created: number;
  payment_attempted: number;
  payment_succeeded: number;
  payment_intent_creation_failed: number;
  payment_failed: number;
  failure_reasons: AdminCheckoutFailureReason[];
}

export interface AdminCartAnalytics {
  days: AnalyticsDays;
  new_carts: number;
  active_carts: number;
  cart_items_updated: number;
  units_in_recently_updated_items: number;
  daily_cart_creations: AnalyticsDayPoint[];
  top_listings: AdminCartListingTrend[];
  top_listings_total: number;
  checkout_funnel: AdminCheckoutFunnel;
}

export async function fetchAdminSearchDemandAnalytics(
  days: AnalyticsDays,
  limit = 10,
  offset = 0,
): Promise<AdminSearchDemandAnalytics> {
  const { data } = await apiClient.get<AdminSearchDemandAnalytics>(
    "/admin/analytics/search-demand",
    { params: { days, limit, offset } },
  );
  return data;
}

export async function notifyAdminSearchDemandSeller(
  term: string,
  sellerShopId: number,
  days: AnalyticsDays,
): Promise<AdminSearchDemandSellerNotificationResponse> {
  const { data } = await apiClient.post<AdminSearchDemandSellerNotificationResponse>(
    "/admin/search-demands/notify-seller",
    { term, seller_shop_id: sellerShopId, days },
  );
  return data;
}

export async function fetchAdminVisitorAnalytics(
  days: AnalyticsDays,
  limit = 10,
  offset = 0,
): Promise<AdminVisitorAnalytics> {
  const { data } = await apiClient.get<AdminVisitorAnalytics>(
    "/admin/analytics/visitors",
    { params: { days, limit, offset } },
  );
  return data;
}

export async function fetchAdminWishlistAnalytics(
  days: AnalyticsDays,
): Promise<AdminWishlistAnalytics> {
  const { data } = await apiClient.get<AdminWishlistAnalytics>(
    "/admin/analytics/wishlists",
    { params: { days } },
  );
  return data;
}

export async function fetchAdminCartAnalytics(
  days: AnalyticsDays,
  limit = 10,
  offset = 0,
): Promise<AdminCartAnalytics> {
  const { data } = await apiClient.get<AdminCartAnalytics>(
    "/admin/analytics/carts",
    { params: { days, limit, offset } },
  );
  return data;
}
