import { apiClient } from "@/lib/api";

export interface SellerMetaCatalogProduct {
  listing_id: number;
  title: string;
  sku: string | null;
  image_url: string | null;
  meta_enabled: boolean;
  brand: string | null;
  gtin: string | null;
  mpn: string | null;
  condition: "new" | "refurbished" | "used";
  google_product_category: string | null;
  age_group: "newborn" | "infant" | "toddler" | "kids" | "adult" | null;
  meta_status: string;
  meta_last_synced_at: string | null;
  meta_last_error: string | null;
  microsoft_enabled: boolean;
  microsoft_status: string;
  microsoft_last_synced_at: string | null;
  microsoft_last_error: string | null;
  pinterest_enabled: boolean;
  pinterest_status: string;
  pinterest_last_synced_at: string | null;
  pinterest_last_error: string | null;
  warnings: string[];
}

export interface SellerMetaCatalogProductsPage {
  total: number;
  limit: number;
  offset: number;
  items: SellerMetaCatalogProduct[];
}

export interface MetaCatalogSummary {
  configured: boolean;
  feed_url: string | null;
  enabled_items: number;
  ready_items: number;
  items_with_errors: number;
  last_sync_at: string | null;
}

export async function fetchSellerMetaCatalogProducts(
  params: { limit: number; offset: number },
  signal?: AbortSignal,
): Promise<SellerMetaCatalogProductsPage> {
  const { data } = await apiClient.get<SellerMetaCatalogProductsPage>(
    "/shops/me/meta-catalog/listings",
    { params, signal },
  );
  return data;
}

export async function searchMetaCatalogCategories(query: string) {
  const { data } = await apiClient.get<string[]>(
    "/shops/me/meta-catalog/categories",
    { params: { q: query } },
  );
  return data;
}

export async function saveSellerMetaCatalogProduct(
  listingId: number,
  payload: Pick<
    SellerMetaCatalogProduct,
    | "meta_enabled"
    | "brand"
    | "gtin"
    | "mpn"
    | "condition"
    | "google_product_category"
    | "age_group"
  >,
) {
  const { data } = await apiClient.patch<SellerMetaCatalogProduct>(
    `/shops/me/meta-catalog/listings/${listingId}`,
    payload,
  );
  return data;
}

export async function fetchAdminMetaCatalogSummary() {
  const { data } = await apiClient.get<MetaCatalogSummary>(
    "/admin/meta-catalog/summary",
  );
  return data;
}

export interface MicrosoftCatalogSummary {
  configured: boolean;
  enabled_items: number;
  items_with_errors: number;
  last_sync_at: string | null;
}

export async function saveSellerMicrosoftProduct(
  listingId: number,
  microsoftEnabled: boolean,
) {
  const { data } = await apiClient.patch<SellerMetaCatalogProduct>(
    `/shops/me/microsoft-catalog/listings/${listingId}`,
    { microsoft_enabled: microsoftEnabled },
  );
  return data;
}

export async function fetchAdminMicrosoftCatalogSummary() {
  const { data } = await apiClient.get<MicrosoftCatalogSummary>(
    "/admin/microsoft-catalog/summary",
  );
  return data;
}

export async function syncAdminMicrosoftCatalog() {
  const { data } = await apiClient.post<{
    status: string;
    item_count: number;
  }>("/admin/microsoft-catalog/sync");
  return data;
}

export async function syncAdminMetaCatalog() {
  const { data } = await apiClient.post<{
    status: string;
    item_count: number;
    handle: string;
    error_count: number;
  }>("/admin/meta-catalog/sync");
  return data;
}

export interface PinterestCatalogSummary {
  configured: boolean;
  feed_url: string | null;
  enabled_items: number;
  items_with_errors: number;
  last_sync_at: string | null;
}

export async function saveSellerPinterestProduct(
  listingId: number,
  pinterestEnabled: boolean,
) {
  const { data } = await apiClient.patch<SellerMetaCatalogProduct>(
    `/shops/me/pinterest-catalog/listings/${listingId}`,
    { pinterest_enabled: pinterestEnabled },
  );
  return data;
}

export async function fetchAdminPinterestCatalogSummary() {
  const { data } = await apiClient.get<PinterestCatalogSummary>(
    "/admin/pinterest-catalog/summary",
  );
  return data;
}

export async function syncAdminPinterestCatalog() {
  const { data } = await apiClient.post<{
    status: string;
    item_count: number;
  }>("/admin/pinterest-catalog/sync");
  return data;
}
