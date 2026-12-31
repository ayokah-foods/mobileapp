import { unstable_cache } from "next/cache";
import {
  fetchCategoryListingsBySlug,
  fetchHomepageFeed,
  type CategoryListingsRequestContext,
} from "@/services/listings";
import {
  fetchCategories,
  fetchCategoryBySlug,
  fetchCategoryChildrenBySlug,
  type FetchCategoriesParams,
} from "@/services/categories";

export const getCachedHomepageFeed = unstable_cache(
  async (countryCode: string) =>
    fetchHomepageFeed(undefined, {
      countryCode: countryCode || undefined,
    }),
  ["homepage-feed-v1"],
  { revalidate: 300, tags: ["homepage-feed"] },
);

export const getCachedCategoryListings = unstable_cache(
  async (
    slug: string,
    limit: number,
    offset: number,
    listingType: string,
    countryCode: string,
  ) =>
    fetchCategoryListingsBySlug(
      slug,
      {
        limit,
        offset,
        listingType:
          listingType === "product" || listingType === "service"
            ? listingType
            : undefined,
      },
      undefined,
      {
        countryCode: countryCode || undefined,
      } satisfies CategoryListingsRequestContext,
    ),
  ["category-listings-v1"],
  { revalidate: 60, tags: ["category-listings"] },
);

export const getCachedCategoryBySlug = unstable_cache(
  async (slug: string) => fetchCategoryBySlug(slug),
  ["category-by-slug-v1"],
  { revalidate: 600, tags: ["category"] },
);

export const getCachedCategoryChildren = unstable_cache(
  async (slug: string) => fetchCategoryChildrenBySlug(slug),
  ["category-children-v1"],
  { revalidate: 600, tags: ["category"] },
);

export const getCachedCategories = unstable_cache(
  async (type: string, onlyActive: boolean) =>
    fetchCategories({
      type:
        type === "product" || type === "service"
          ? type
          : undefined,
      only_active: onlyActive,
    } satisfies FetchCategoriesParams),
  ["categories-v1"],
  { revalidate: 600, tags: ["category"] },
);
