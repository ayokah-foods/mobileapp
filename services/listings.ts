import { apiClient } from "@/lib/api";

export interface ListingImage {
  url: string;
  public_id?: string | null;
  is_primary?: boolean;
}

export interface CategoryListing {
  id: number;
  title: string;
  slug: string;
  description?: string | null;
  type: "product" | "service";
  regular_price: number;
  sales_price: number | null;
  currency: string;
  display_regular_price: number;
  display_sales_price: number | null;
  display_currency: string;
  conversion_rate: number | null;
  conversion_applied: boolean;
  images: ListingImage[];
}

export interface CategoryListingsPage {
  total: number;
  limit: number;
  offset: number;
  currency: string;
  items: CategoryListing[];
}

export interface CategoryListingsRequestContext {
  forwardedFor?: string | null;
  countryCode?: string | null;
}

interface CategoryListingsParams {
  limit?: number;
  offset?: number;
  search?: string;
  listingType?: "product" | "service";
}

export type PublicListingsParams = CategoryListingsParams;

export type SellerListingStatus =
  | "DRAFT"
  | "ACTIVE"
  | "INACTIVE"
  | "ARCHIVED";

export interface SellerListing {
  id: number;
  shop_id: number;
  category_id: number | null;
  title: string;
  slug: string;
  description: string | null;
  type: "product" | "service";
  status: SellerListingStatus;
  regular_price: number;
  sales_price: number | null;
  currency: string;
  sku: string | null;
  stock_quantity: number;
  views: number;
  attributes: Record<string, unknown> | null;
  images: ListingImage[];
  created_at: string;
  updated_at: string;
}

export interface SellerListingsPage {
  total: number;
  limit: number;
  offset: number;
  items: SellerListing[];
}

export interface SellerListingsParams {
  limit?: number;
  offset?: number;
  search?: string;
  status?: SellerListingStatus;
  listingType?: "product" | "service";
}

export interface GlobalAttribute {
  id: number;
  name: string;
  slug: string;
  values: string[];
  is_required: boolean;
  is_active: boolean;
}

function getRequestHeaders(
  requestContext?: CategoryListingsRequestContext,
): Record<string, string> {
  const headers: Record<string, string> = {};
  if (requestContext?.forwardedFor) {
    headers["x-forwarded-for"] = requestContext.forwardedFor;
  }
  if (requestContext?.countryCode) {
    headers["x-country-code"] = requestContext.countryCode;
  }
  return headers;
}

export async function fetchPublicListings(
  params: PublicListingsParams = {},
  signal?: AbortSignal,
  requestContext?: CategoryListingsRequestContext,
): Promise<CategoryListingsPage> {
  const { data } = await apiClient.get<CategoryListingsPage>("/listings", {
    params: {
      limit: params.limit ?? 20,
      offset: params.offset ?? 0,
      ...(params.search ? { search_query: params.search } : {}),
      ...(params.listingType ? { listing_type: params.listingType } : {}),
    },
    headers: getRequestHeaders(requestContext),
    signal,
  });

  return data;
}

export async function fetchCategoryListingsBySlug(
  slug: string,
  params: CategoryListingsParams = {},
  signal?: AbortSignal,
  requestContext?: CategoryListingsRequestContext,
): Promise<CategoryListingsPage> {
  const { data } = await apiClient.get<CategoryListingsPage>(
    `/listings/category/${encodeURIComponent(slug)}`,
    {
      params: {
        limit: params.limit ?? 20,
        offset: params.offset ?? 0,
        ...(params.search ? { search: params.search } : {}),
        ...(params.listingType ? { listing_type: params.listingType } : {}),
      },
      headers: getRequestHeaders(requestContext),
      signal,
    },
  );

  return data;
}

export async function fetchSellerListings(
  params: SellerListingsParams = {},
  signal?: AbortSignal,
): Promise<SellerListingsPage> {
  const { data } = await apiClient.get<SellerListingsPage>(
    "/listings/seller/my-listings",
    {
      params: {
        limit: params.limit ?? 10,
        offset: params.offset ?? 0,
        ...(params.search ? { search_query: params.search } : {}),
        ...(params.status ? { status_filter: params.status } : {}),
        ...(params.listingType ? { listing_type: params.listingType } : {}),
      },
      signal,
    },
  );
  return data;
}

export async function fetchGlobalAttributes(
  signal?: AbortSignal,
): Promise<GlobalAttribute[]> {
  const { data } = await apiClient.get<GlobalAttribute[]>("/attributes", {
    signal,
  });
  return data;
}

export async function patchSellerListing(
  listingId: number,
  payload: {
    title?: string;
    description?: string | null;
    regular_price?: number;
    sales_price?: number | null;
    status?: SellerListingStatus;
  },
): Promise<SellerListing> {
  const { data } = await apiClient.patch<SellerListing>(
    `/listings/${listingId}`,
    payload,
  );
  return data;
}

export async function updateSellerListingStock(
  listingId: number,
  stockQuantity: number,
): Promise<SellerListing> {
  const { data } = await apiClient.patch<SellerListing>(
    `/listings/${listingId}/stock`,
    { stock_quantity: stockQuantity },
  );
  return data;
}

export async function updateSellerListingAttributes(
  listingId: number,
  attributes: Record<string, unknown>,
): Promise<SellerListing> {
  const { data } = await apiClient.patch<SellerListing>(
    `/listings/${listingId}/attributes`,
    { attributes },
  );
  return data;
}

export async function deleteSellerListing(listingId: number): Promise<void> {
  await apiClient.delete(`/listings/${listingId}`);
}
