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
