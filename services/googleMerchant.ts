import { apiClient } from "@/lib/api";

export interface GoogleMerchantProduct {
  listing_id: number;
  title: string;
  sku: string | null;
  image_url: string | null;
  google_enabled: boolean;
  google_status: string;
  google_last_synced_at: string | null;
  google_last_error: string | null;
  brand: string | null;
  gtin: string | null;
  mpn: string | null;
  condition: "new" | "refurbished" | "used";
  google_product_category: string | null;
  age_group: "newborn" | "infant" | "toddler" | "kids" | "adult" | null;
  warnings: string[];
}

export interface GoogleMerchantProductsPage {
  total: number;
  limit: number;
  offset: number;
  items: GoogleMerchantProduct[];
}

export interface GoogleMerchantProfilePatch {
  google_enabled: boolean;
  brand?: string | null;
  gtin?: string | null;
  mpn?: string | null;
  condition?: "new" | "refurbished" | "used";
  google_product_category?: string | null;
  age_group?: "newborn" | "infant" | "toddler" | "kids" | "adult" | null;
}

export interface GoogleMerchantSummary {
  configured: boolean;
  configuration_issues: string[];
  enabled_items: number;
  ready_items: number;
  items_with_errors: number;
  last_sync_at: string | null;
  error_items: GoogleMerchantProductError[];
  error_items_truncated: boolean;
}

export interface GoogleMerchantProductError {
  listing_id: number;
  title: string;
  seller_name: string | null;
  error: string;
}

export async function fetchSellerGoogleProducts(
  params: { limit: number; offset: number },
  signal?: AbortSignal,
) {
  const { data } = await apiClient.get<GoogleMerchantProductsPage>(
    "/shops/me/google-merchant/listings",
    { params, signal },
  );
  return data;
}

export async function searchGoogleMerchantCategories(query: string) {
  const { data } = await apiClient.get<string[]>(
    "/shops/me/google-merchant/categories",
    { params: { q: query } },
  );
  return data;
}

export async function saveSellerGoogleProduct(
  listingId: number,
  payload: GoogleMerchantProfilePatch,
) {
  const { data } = await apiClient.patch<GoogleMerchantProduct>(
    `/shops/me/google-merchant/listings/${listingId}`,
    payload,
  );
  return data;
}

export async function fetchAdminGoogleMerchantSummary() {
  const { data } = await apiClient.get<GoogleMerchantSummary>(
    "/admin/google-merchant/summary",
  );
  return data;
}

export async function syncAdminGoogleMerchant() {
  const { data } = await apiClient.post<{
    status: string;
    item_count: number;
    error_count: number;
  }>("/admin/google-merchant/sync");
  return data;
}
